import base64
import logging
import secrets
import time
import uuid
from datetime import UTC, date, datetime
from decimal import Decimal

import httpx
from fastapi import APIRouter, BackgroundTasks, Header, HTTPException, Request, status
from sqlalchemy import select

from app.integracoes.leitor_comprovante import obter_leitor_comprovante
from app.modulos.assistente import mensagens
from app.modulos.assistente.audio import processar_audio_mensagem
from app.modulos.assistente.extrator import (
    IntencaoMensagem,
    TipoTransacao,
    eh_pergunta_saldo,
    eh_saudacao,
    extrair_valor,
    extrair_vencimento,
    identificar_categoria,
    identificar_tipo_resposta,
    normalizar_texto,
    processar_texto_mensagem,
)
from app.modulos.assistente.sessao import (
    CampoFaltando,
    RegistroPendente,
    normalizar_resposta,
    sessao_assistente,
)
from app.modulos.contas import servico as servico_contas
from app.modulos.contas.esquemas import (
    ContaCadastroEntrada,
    hoje_brasilia,
    vencimento_minimo,
)
from app.modulos.contas.modelos import Conta
from app.modulos.identidade.esquemas import normalizar_telefone
from app.modulos.identidade.modelos import Usuario
from app.modulos.identidade.seguranca import hash_telefone
from app.modulos.resumo import servico as servico_resumo
from app.modulos.transacoes import servico as servico_transacoes
from app.modulos.transacoes.esquemas import OrigemTransacao, TransacaoRegistroEntrada
from app.modulos.transacoes.esquemas import TipoTransacao as TipoTransacaoBD
from app.nucleo.banco import SessaoLocal
from app.nucleo.config import settings
from app.nucleo.portas import LeituraComprovante

router = APIRouter()
logger = logging.getLogger(__name__)


def enfileirar_processamento_audio(
    remetente: str,
    data: dict,
    background_tasks: BackgroundTasks,
) -> None:
    """Envia a transcrição de áudio para o worker Celery; em dev sem broker, usa BackgroundTasks."""
    try:
        from app.modulos.assistente.tarefas import processar_audio_tarefa

        processar_audio_tarefa.delay(remetente, data)
    except Exception as erro:
        logger.warning(
            "Fila Celery indisponível (%s); processando áudio em background local.",
            type(erro).__name__,
        )
        background_tasks.add_task(processar_audio_mensagem, remetente, data)


@router.post("/webhook/whatsapp")
async def receber_mensagem(
    request: Request,
    background_tasks: BackgroundTasks,
    apikey: str | None = Header(None, alias="apikey"),
):
    payload = await request.json()
    chave_recebida = apikey or payload.get("apikey")

    if not chave_recebida or not secrets.compare_digest(
        chave_recebida, settings.AUTHENTICATION_API_KEY
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Acesso não autorizado: API Key inválida ou ausente.",
        )

    event = payload.get("event", "")

    # Filtra apenas mensagens recebidas no evento
    if event == "messages.upsert":
        data = payload.get("data", {})
        key = data.get("key", {})

        remetente = key.get("remoteJid", "")

        # Ignora mensagens enviadas pelo próprio assistente
        if (
            not key.get("fromMe")
            and remetente
            and not remetente.endswith("@broadcast")
            and not remetente.endswith("@g.us")
        ):
            # Extrai o texto ou áudio da mensagem
            message_content = data.get("message", {})
            audio_msg = message_content.get("audioMessage")
            texto = message_content.get("conversation") or message_content.get(
                "extendedTextMessage", {}
            ).get("text")

            if audio_msg:
                duracao = audio_msg.get("seconds")
                if (
                    isinstance(duracao, (int, float))
                    and duracao > settings.AUDIO_MAX_DURACAO_SEGUNDOS
                ):
                    background_tasks.add_task(
                        enviar_mensagem, remetente, mensagens.audio_muito_longo()
                    )
                else:
                    background_tasks.add_task(
                        enviar_mensagem, remetente, mensagens.audio_recebido()
                    )
                    enfileirar_processamento_audio(remetente, data, background_tasks)
            elif texto:
                print("\n[Whatsapp] Mensagem recebida via webhook.")
                # Processa a resposta em background para responder ao webhook
                background_tasks.add_task(processar_responder, remetente, texto)
            elif "imageMessage" in message_content:
                # RF14: foto de comprovante, nota fiscal ou conta
                background_tasks.add_task(processar_foto, remetente, data)

    return {"status": "SUCCESS"}


def buscar_usuario_telefone(telefone: str) -> Usuario | None:
    try:
        tel = normalizar_telefone(telefone)
        hash_tel = hash_telefone(tel)
        with SessaoLocal() as sessao:
            stmt = select(Usuario).where(Usuario.hash_telefone == hash_tel)
            return sessao.scalars(stmt).first()
    except Exception as e:
        print(f"[Aviso] Erro ao buscar usuário no banco: ({e}).")
        return None


async def processar_responder(
    remetente: str,
    texto: str,
    origem: OrigemTransacao = OrigemTransacao.WHATSAPP_TEXTO,
):
    telefone = remetente.split("@")[0] if "@" in remetente else remetente

    usuario = buscar_usuario_telefone(telefone)
    if not usuario:
        resposta = mensagens.usuario_nao_encontrado()
        await enviar_mensagem(remetente, resposta)
        return

    # RF24: "parar resumo" e "voltar resumo" valem a qualquer momento
    resposta_resumo = servico_resumo.tratar_comando(usuario.id, texto)
    if resposta_resumo:
        await enviar_mensagem(remetente, resposta_resumo)
        return

    if eh_pergunta_saldo(texto):
        mes = datetime.now(servico_transacoes.FUSO_BRASILIA).strftime("%Y-%m")
        with SessaoLocal() as sessao_db:
            saldo = servico_transacoes.resumir_mes(sessao_db, usuario.id, mes).saldo
        await enviar_mensagem(remetente, mensagens.resposta_saldo(saldo))
        return

    if await _tratar_pagamento_conta(remetente, telefone, usuario, texto):
        return

    pendencia, expirou = sessao_assistente.obter_pendencia(telefone)

    if (
        pendencia is None
        and expirou is True
        and (
            sessao_assistente.resposta_sim(texto)
            or sessao_assistente.resposta_nao(texto)
        )
    ):
        await enviar_mensagem(remetente, mensagens.confirmacao_expirada())
        return

    if pendencia and pendencia.faltando:
        # RF16: a mensagem responde ao dado que o assistente pediu
        await enviar_mensagem(
            remetente, completar_lancamento(telefone, pendencia, texto)
        )
        return

    if pendencia:
        if sessao_assistente.resposta_sim(texto):
            resposta = registrar_confirmado(telefone, usuario.id, pendencia)
            await enviar_mensagem(remetente, resposta)
            return

        if sessao_assistente.resposta_nao(texto):
            correcao = processar_texto_mensagem(texto)

            nova_categoria = (
                correcao.categoria
                if correcao.categoria not in {"Outros", "Outras Receitas"}
                else pendencia.categoria
            )

            novo_valor = (
                correcao.valor if correcao.valor is not None else pendencia.valor
            )

            novo_vencimento = pendencia.vencimento
            if pendencia.tipo == TipoTransacao.CONTA_PAGAR:
                venc_corrigido = extrair_vencimento(texto)
                if venc_corrigido is not None and venc_corrigido >= vencimento_minimo(
                    hoje_brasilia()
                ):
                    novo_vencimento = venc_corrigido

            if (
                correcao.valor is not None
                or nova_categoria != pendencia.categoria
                or novo_vencimento != pendencia.vencimento
            ):
                sessao_assistente.salvar_pendencia(
                    telefone=telefone,
                    tipo=pendencia.tipo,
                    valor=novo_valor,
                    categoria=nova_categoria,
                    descricao=pendencia.descricao,
                    origem=pendencia.origem,
                    vencimento=novo_vencimento,
                )

                if pendencia.tipo == TipoTransacao.RECEITA:
                    resposta = mensagens.confirmacao_renda(novo_valor, nova_categoria)
                elif (
                    pendencia.tipo == TipoTransacao.CONTA_PAGAR
                    and novo_vencimento is not None
                ):
                    resposta = mensagens.confirmacao_conta_pagar(
                        novo_valor, novo_vencimento, nova_categoria
                    )
                else:
                    resposta = mensagens.confirmacao_gasto(novo_valor, nova_categoria)

                await enviar_mensagem(remetente, resposta)
                return

            sessao_assistente.limpar_pendencia(telefone)
            await enviar_mensagem(remetente, mensagens.registro_cancelado())
            return

        sessao_assistente.limpar_pendencia(telefone)

    intencao = processar_texto_mensagem(texto)
    resposta = responder_intencao(telefone, usuario, intencao, origem)
    await enviar_mensagem(remetente, resposta)


def _eh_comando_pagar(texto: str) -> bool:
    return normalizar_resposta(texto) in {
        "pago",
        "paga",
        "paguei",
        "ja paguei",
        "pago sim",
    }


# RF31 (#181): além das respostas exatas, frases de pagamento sem valor ("paguei a
# luz", "pode dar baixa", "já está pago") dão baixa na conta que recebeu o aviso
PALAVRAS_DE_PAGAMENTO = {
    "pago",
    "paga",
    "paguei",
    "pagamos",
    "pagou",
    "quitei",
    "quitado",
    "quitada",
    "baixa",
}
NEGACOES = {"nao", "nem"}
# Palavras que não dizem qual conta foi paga
PALAVRAS_NEUTRAS_NO_PAGAMENTO = {
    "a",
    "o",
    "as",
    "os",
    "de",
    "da",
    "do",
    "das",
    "dos",
    "e",
    "eu",
    "ja",
    "sim",
    "ok",
    "hoje",
    "ontem",
    "agora",
    "cedo",
    "pouco",
    "conta",
    "contas",
    "boleto",
    "fatura",
    "pode",
    "dar",
    "esta",
    "ta",
    "foi",
    "isso",
    "essa",
    "esse",
    "tudo",
    "certo",
    "obrigado",
    "obrigada",
    "la",
    "mesmo",
    "acabei",
    "aqui",
    "minha",
    "meu",
}


def _palavras(texto: str) -> list[str]:
    """Palavras da mensagem sem acento e sem emoji ("pago 👍" -> ["pago"])."""
    return [
        palavra
        for palavra in normalizar_resposta(texto).split()
        if any(c.isalpha() for c in palavra)
    ]


def _parece_pagamento(texto: str) -> bool:
    """Frase que avisa um pagamento, sem negação e sem valor. Com valor ("paguei 50
    na luz") é um gasto e segue o fluxo normal."""
    palavras = set(_palavras(texto))
    if palavras & NEGACOES or not palavras & PALAVRAS_DE_PAGAMENTO:
        return False
    valor, _ = extrair_valor(texto)
    return valor is None


def _contas_citadas(texto: str, contas: list[Conta]) -> list[Conta]:
    """Contas que a frase cita pelo nome ("paguei a luz" -> a conta "Luz"). Frase sem
    nome ("paguei a conta") vale para todas. Nome que não é de nenhuma conta avisada
    ("paguei o mercado") não devolve nenhuma: não é sobre o aviso."""
    citadas = {
        palavra
        for palavra in _palavras(texto)
        if palavra not in PALAVRAS_DE_PAGAMENTO | PALAVRAS_NEUTRAS_NO_PAGAMENTO
    }
    if not citadas:
        return contas
    return [
        conta for conta in contas if citadas & set(_palavras(conta.descricao or ""))
    ]


def _eh_lancamento(texto: str) -> bool:
    """Mensagem com valor que não é só o número de uma opção da lista."""
    if normalizar_resposta(texto).isdigit():
        return False
    valor, _ = extrair_valor(texto)
    return valor is not None


def _descricao_opcao_conta(conta: Conta) -> str:
    nome = conta.descricao or "Conta sem descrição"
    return f"{nome} — vence em {conta.vencimento_em:%d/%m}, {mensagens.formatar_moeda(round(conta.valor * 100))}"


def _indice_conta_escolhida(texto: str, contas: list[Conta]) -> int | None:
    normalizado = normalizar_resposta(texto)
    if normalizado.isdigit():
        indice = int(normalizado) - 1
        return indice if 0 <= indice < len(contas) else None

    termos_genericos = {"conta", "descricao", "sem descricao"}
    correspondencias = [
        indice
        for indice, conta in enumerate(contas)
        if (descricao := normalizar_resposta(conta.descricao or "conta sem descricao"))
        in normalizado
        or (
            len(normalizado) >= 3
            and normalizado not in termos_genericos
            and normalizado in descricao
        )
    ]
    return correspondencias[0] if len(correspondencias) == 1 else None


async def _tratar_pagamento_conta(
    remetente: str, telefone: str, usuario: Usuario, texto: str
) -> bool:
    ids_pendentes, _ = sessao_assistente.obter_pagamento_pendente(telefone)
    if ids_pendentes is not None:
        if quer_cancelar(texto):
            sessao_assistente.limpar_pagamento_pendente(telefone)
            await enviar_mensagem(remetente, mensagens.escolha_conta_cancelada())
            return True

        try:
            contas_ids = [uuid.UUID(conta_id) for conta_id in ids_pendentes]
        except (TypeError, ValueError):
            logger.warning("Escolha de conta inválida na sessão do assistente.")
            sessao_assistente.limpar_pagamento_pendente(telefone)
            await enviar_mensagem(remetente, mensagens.nenhuma_conta_para_pagar())
            return True

        with SessaoLocal() as sessao_db:
            contas_encontradas = servico_contas.contas_por_ids(
                sessao_db, usuario.id, contas_ids
            )
        por_id = {str(conta.id): conta for conta in contas_encontradas}
        contas = [por_id[conta_id] for conta_id in ids_pendentes if conta_id in por_id]
        if not contas:
            sessao_assistente.limpar_pagamento_pendente(telefone)
            await enviar_mensagem(remetente, mensagens.nenhuma_conta_para_pagar())
            return True

        indice = _indice_conta_escolhida(texto, contas)
        if indice is None and _eh_lancamento(texto):
            # A pessoa mudou de assunto ("gastei 30 no mercado"): segue o fluxo normal
            sessao_assistente.limpar_pagamento_pendente(telefone)
            return False
        if indice is None:
            await enviar_mensagem(
                remetente,
                mensagens.pedir_escolha_conta(
                    [_descricao_opcao_conta(conta) for conta in contas]
                ),
            )
            return True

        conta = contas[indice]
        if conta.pagamento_em is not None:
            sessao_assistente.limpar_pagamento_pendente(telefone)
            await enviar_mensagem(
                remetente, mensagens.conta_ja_marcada_paga(conta.descricao)
            )
            return True

        with SessaoLocal() as sessao_db:
            try:
                servico_contas.definir_pagamento(
                    sessao_db, usuario.id, conta.id, paga=True
                )
            except servico_contas.ContaNaoEncontrada:
                sessao_assistente.limpar_pagamento_pendente(telefone)
                await enviar_mensagem(remetente, mensagens.nenhuma_conta_para_pagar())
                return True
        sessao_assistente.limpar_pagamento_pendente(telefone)
        await enviar_mensagem(remetente, mensagens.conta_marcada_paga(conta.descricao))
        return True

    exato = _eh_comando_pagar(texto)
    if not exato:
        # Com uma pergunta do assistente em aberto ("foi um gasto, uma entrada ou uma
        # conta a pagar?"), a frase responde a ela: só as respostas exatas dão baixa
        pendencia, _ = sessao_assistente.obter_pendencia(telefone)
        if (pendencia and pendencia.faltando) or not _parece_pagamento(texto):
            return False

    with SessaoLocal() as sessao_db:
        contas = servico_transacoes.contas_com_aviso_whatsapp(sessao_db, usuario.id)
        if not exato:
            contas = _contas_citadas(texto, contas)
            if not contas:
                # Não fala de uma conta avisada: pode ser um gasto ("paguei o mercado")
                return False
        if not contas:
            await enviar_mensagem(remetente, mensagens.nenhuma_conta_para_pagar())
            return True
        if len(contas) == 1:
            try:
                conta = servico_contas.definir_pagamento(
                    sessao_db, usuario.id, contas[0].id, paga=True
                )
            except servico_contas.ContaNaoEncontrada:
                await enviar_mensagem(remetente, mensagens.nenhuma_conta_para_pagar())
                return True
            await enviar_mensagem(
                remetente, mensagens.conta_marcada_paga(conta.descricao)
            )
            return True

    sessao_assistente.salvar_pagamento_pendente(
        telefone, [str(conta.id) for conta in contas]
    )
    await enviar_mensagem(
        remetente,
        mensagens.pedir_escolha_conta(
            [_descricao_opcao_conta(conta) for conta in contas]
        ),
    )
    return True


def responder_intencao(
    telefone: str,
    usuario: Usuario,
    intencao: IntencaoMensagem,
    origem: OrigemTransacao = OrigemTransacao.WHATSAPP_TEXTO,
) -> str:
    """Pede a confirmação (RF15) ou, se faltou algum dado, explica o motivo em
    linguagem simples e pede só o que falta (RF16)."""
    if intencao.sucesso and intencao.valor is not None:
        return pedir_confirmacao(
            telefone,
            intencao.tipo,
            intencao.valor,
            intencao.categoria,
            intencao.descricao,
            origem,
        )

    if eh_saudacao(intencao.descricao):
        nome_usuario = getattr(usuario, "nome", "") or ""
        primeiro_nome = nome_usuario.split()[0] if nome_usuario.split() else None
        return mensagens.boas_vindas(primeiro_nome)

    if intencao.motivo_recusa == "futuro":
        return mensagens.explicar_futuro()

    if intencao.motivo_recusa == "multiplas_transacoes":
        return mensagens.explicar_varios_valores()

    if intencao.motivo_recusa == "sem_valor":
        sessao_assistente.salvar_pendencia(
            telefone=telefone,
            tipo=intencao.tipo,
            valor=None,
            categoria=intencao.categoria,
            descricao=intencao.descricao,
            faltando=CampoFaltando.VALOR,
            origem=origem,
        )
        return mensagens.pedir_valor(
            intencao.tipo == TipoTransacao.RECEITA, intencao.categoria
        )

    return mensagens.mensagem_nao_compreendida()


def pedir_confirmacao(
    telefone: str,
    tipo: TipoTransacao,
    valor: int,
    categoria: str,
    descricao: str,
    origem: OrigemTransacao = OrigemTransacao.WHATSAPP_TEXTO,
    vencimento: date | None = None,
) -> str:
    sessao_assistente.salvar_pendencia(
        telefone=telefone,
        tipo=tipo,
        valor=valor,
        categoria=categoria,
        descricao=descricao,
        origem=origem,
        vencimento=vencimento,
    )
    if tipo == TipoTransacao.RECEITA:
        return mensagens.confirmacao_renda(valor, categoria)
    if tipo == TipoTransacao.CONTA_PAGAR and vencimento is not None:
        return mensagens.confirmacao_conta_pagar(valor, vencimento, categoria)
    return mensagens.confirmacao_gasto(valor, categoria)


def quer_cancelar(texto: str) -> bool:
    return normalizar_resposta(texto) in PALAVRAS_CANCELAR


PALAVRAS_CANCELAR = {
    "cancelar",
    "cancela",
    "esquece",
    "deixa",
    "deixa pra la",
    "desisto",
    "nao",
    "n",
    "parar",
}


def proximo_faltando(pendencia: RegistroPendente) -> CampoFaltando | None:
    """Ordem das perguntas: valor, depois tipo (gasto/entrada/conta a pagar),
    depois vencimento (se conta a pagar), depois com o quê.
    Categoria vazia quer dizer que ninguém a identificou (ex.: foto ilegível)."""
    if pendencia.valor is None:
        return CampoFaltando.VALOR
    if pendencia.tipo == TipoTransacao.DESCONHECIDO:
        return CampoFaltando.TIPO
    if pendencia.tipo == TipoTransacao.CONTA_PAGAR and pendencia.vencimento is None:
        return CampoFaltando.VENCIMENTO
    if not pendencia.categoria:
        return CampoFaltando.CATEGORIA
    return None


def completar_lancamento(telefone: str, pendencia: RegistroPendente, texto: str) -> str:
    """RF16: preenche o dado que faltava com a resposta da pessoa. Se ela não
    responder o que foi pedido, o assistente pergunta de novo em vez de descartar o
    lançamento; só desiste quando a pessoa pede para cancelar."""
    if quer_cancelar(texto):
        sessao_assistente.limpar_pendencia(telefone)
        return mensagens.registro_cancelado()

    campo = pendencia.faltando
    tipo, valor, categoria, vencimento = (
        pendencia.tipo,
        pendencia.valor,
        pendencia.categoria,
        pendencia.vencimento,
    )

    if campo == CampoFaltando.VALOR:
        valor, _ = extrair_valor(texto)
        if valor is None:
            _manter_rascunho(telefone, pendencia)
            return mensagens.valor_ainda_nao_entendido()
    elif campo == CampoFaltando.TIPO:
        tipo = identificar_tipo_resposta(texto)
        if tipo == TipoTransacao.DESCONHECIDO:
            _manter_rascunho(telefone, pendencia)
            return mensagens.tipo_ainda_nao_entendido()
    elif campo == CampoFaltando.VENCIMENTO:
        vencimento = extrair_vencimento(texto, aceitar_dia_isolado=True)
        if vencimento is None or vencimento < vencimento_minimo(hoje_brasilia()):
            _manter_rascunho(telefone, pendencia)
            return mensagens.vencimento_ainda_nao_entendido()
    elif campo == CampoFaltando.CATEGORIA:
        # Sem palavra conhecida, fica em "Outros": a pessoa já disse o que foi
        categoria = identificar_categoria(normalizar_texto(texto), tipo)

    atualizada = RegistroPendente(
        tipo=tipo,
        valor=valor,
        categoria=categoria,
        descricao=pendencia.descricao or texto.strip(),
        criado=pendencia.criado,
        origem=pendencia.origem,
        vencimento=vencimento,
    )
    falta = proximo_faltando(atualizada)
    if falta is None:
        return pedir_confirmacao(
            telefone,
            tipo,
            valor,
            categoria,
            atualizada.descricao,
            atualizada.origem,
            atualizada.vencimento,
        )

    atualizada.faltando = falta
    _manter_rascunho(telefone, atualizada)
    return _pergunta(atualizada)


def _pergunta(pendencia: RegistroPendente, motivo: str | None = None) -> str:
    receita = pendencia.tipo == TipoTransacao.RECEITA
    if pendencia.faltando == CampoFaltando.VALOR:
        desconhecido = pendencia.tipo == TipoTransacao.DESCONHECIDO
        return mensagens.pedir_valor(
            None if desconhecido else receita, pendencia.categoria, motivo
        )
    if pendencia.faltando == CampoFaltando.TIPO:
        return mensagens.pedir_tipo(pendencia.valor, motivo)
    if pendencia.faltando == CampoFaltando.VENCIMENTO:
        return mensagens.pedir_vencimento(pendencia.valor, motivo)
    return mensagens.pedir_categoria(
        receita,
        pendencia.valor,
        motivo,
        conta_pagar=pendencia.tipo == TipoTransacao.CONTA_PAGAR,
    )


def _manter_rascunho(telefone: str, pendencia: RegistroPendente) -> None:
    sessao_assistente.salvar_pendencia(
        telefone=telefone,
        tipo=pendencia.tipo,
        valor=pendencia.valor,
        categoria=pendencia.categoria,
        descricao=pendencia.descricao,
        faltando=pendencia.faltando,
        origem=pendencia.origem,
        vencimento=pendencia.vencimento,
    )


# Categoria do assistente -> categoria do app (tblCategoria), para o gasto aparecer
# por categoria no Extrato e no resumo (#138). Entradas não têm categoria no app.
CATEGORIA_NO_APP = {
    "Farmácia": "Saúde",
    "Saúde": "Saúde",
    "Alimentação": "Alimentação",
    "Transporte": "Transporte",
    "Moradia": "Moradia",
    "Lazer": "Lazer",
    "Outros": "Outros",
}


def _categoria_do_app(sessao_db, pendencia: RegistroPendente) -> int | None:
    if pendencia.tipo not in (TipoTransacao.GASTO, TipoTransacao.CONTA_PAGAR):
        return None
    nome = CATEGORIA_NO_APP.get(pendencia.categoria)
    if nome is None:
        return None
    try:
        return servico_contas.id_da_categoria(sessao_db, nome)
    except Exception:
        # A categoria é opcional: sem ela, o gasto é gravado do mesmo jeito
        logger.warning("Categoria do assistente não encontrada no app")
        return None


def registrar_confirmado(
    telefone: str, usuario_id: uuid.UUID, pendencia: RegistroPendente
) -> str:
    """Grava o lançamento confirmado (transação ou conta a pagar). Se o banco falhar,
    avisa e guarda a pendência para a pessoa tentar de novo: nada é perdido em silêncio
    (RF16)."""
    valor_decimal = Decimal(pendencia.valor) / Decimal(100)

    if pendencia.tipo == TipoTransacao.CONTA_PAGAR and pendencia.vencimento is not None:
        try:
            with SessaoLocal() as sessao_db:
                servico_contas.cadastrar(
                    sessao=sessao_db,
                    usuario_id=usuario_id,
                    dados=ContaCadastroEntrada(
                        vencimento_em=pendencia.vencimento,
                        valor=valor_decimal,
                        descricao=(pendencia.descricao or pendencia.categoria)[:255],
                        categoria_id=_categoria_do_app(sessao_db, pendencia),
                    ),
                )
        except Exception:
            logger.exception("Falha ao cadastrar conta a pagar do assistente")
            _manter_rascunho(telefone, pendencia)
            return mensagens.falha_ao_salvar()

        sessao_assistente.limpar_pendencia(telefone)
        return mensagens.confirmacao_sucesso_conta_pagar(
            pendencia.valor, pendencia.vencimento, pendencia.categoria
        )

    tipo_bd = (
        TipoTransacaoBD.ENTRADA
        if pendencia.tipo == TipoTransacao.RECEITA
        else TipoTransacaoBD.SAIDA
    )

    try:
        with SessaoLocal() as sessao_db:
            servico_transacoes.registrar(
                sessao=sessao_db,
                usuario_id=usuario_id,
                dados=TransacaoRegistroEntrada(
                    tipo=tipo_bd,
                    valor=valor_decimal,
                    origem=OrigemTransacao(pendencia.origem),
                    descricao=pendencia.descricao or pendencia.categoria,
                    categoria_id=_categoria_do_app(sessao_db, pendencia),
                ),
            )
    except servico_transacoes.TransacaoJaRegistrada:
        pass
    except Exception:
        # Sem valor nem texto da mensagem no log (RNF05)
        logger.exception("Falha ao registrar transação do assistente")
        _manter_rascunho(telefone, pendencia)
        return mensagens.falha_ao_salvar()

    sessao_assistente.limpar_pendencia(telefone)
    if pendencia.tipo == TipoTransacao.RECEITA:
        return mensagens.confirmacao_sucesso_renda(pendencia.valor, pendencia.categoria)
    return mensagens.confirmacao_sucesso_gasto(pendencia.valor, pendencia.categoria)


# RF14 / RF27: fotos de comprovantes e contas a pagar

# Motivo dito à pessoa quando a foto não trouxe o dado (RF16)
MOTIVOS_FOTO = {
    CampoFaltando.VALOR: "Não consegui ler o valor na foto.",
    CampoFaltando.TIPO: (
        "Não consegui saber pela foto se já foi pago, se entrou dinheiro ou se é uma "
        "conta a pagar."
    ),
    CampoFaltando.VENCIMENTO: "Não consegui ler a data de vencimento na foto.",
    CampoFaltando.CATEGORIA: "Não consegui saber pela foto com o que foi.",
}


async def processar_foto(remetente: str, dados_mensagem: dict) -> None:
    """Lê a foto e pede a confirmação (RF15). O que a foto não trouxe, o assistente
    pede à pessoa (RF16). A imagem fica só na memória e é descartada no fim (LGPD)."""
    telefone = remetente.split("@")[0] if "@" in remetente else remetente

    usuario = buscar_usuario_telefone(telefone)
    if not usuario:
        await enviar_mensagem(remetente, mensagens.usuario_nao_encontrado())
        return

    # Uma foto nova substitui o que estava pendente, como uma mensagem de texto nova
    sessao_assistente.limpar_pendencia(telefone)

    imagem_msg = dados_mensagem.get("message", {}).get("imageMessage", {})
    legenda = (imagem_msg.get("caption") or "").strip() or None
    inicio = time.perf_counter()
    leitura = LeituraComprovante()
    try:
        imagem, tipo_mime = await baixar_imagem(dados_mensagem)
        leitura = await obter_leitor_comprovante().ler(imagem, tipo_mime, legenda)
    except Exception as erro:
        # Sem o conteúdo da foto no log (RNF05)
        logger.warning("Foto não lida: %s", erro.__class__.__name__)
    # RNF04: resposta em até 5 s. Medido desde a S4 (só o tempo, sem dados no log)
    logger.info("Foto processada em %.2f s", time.perf_counter() - inicio)

    await enviar_mensagem(remetente, responder_leitura(telefone, leitura, legenda))


def responder_leitura(
    telefone: str, leitura: LeituraComprovante, legenda: str | None = None
) -> str:
    tipo = TipoTransacao(leitura.tipo) if leitura.tipo else TipoTransacao.DESCONHECIDO
    if tipo == TipoTransacao.DESCONHECIDO and legenda:
        tipo = identificar_tipo_resposta(legenda)
    if not leitura.categoria and legenda:
        # A legenda ("remédio", "mercado") diz com o que foi quando a foto não diz
        pela_legenda = identificar_categoria(normalizar_texto(legenda), tipo)
        if pela_legenda not in {"Outros", "Outras Receitas"}:
            leitura.categoria = pela_legenda
    vencimento = leitura.vencimento
    if vencimento is None and tipo == TipoTransacao.CONTA_PAGAR and legenda:
        vencimento = extrair_vencimento(legenda)
    if vencimento is not None and vencimento < vencimento_minimo(hoje_brasilia()):
        vencimento = None
    pendencia = RegistroPendente(
        tipo=tipo,
        valor=leitura.valor,
        categoria=leitura.categoria,
        descricao=leitura.descricao,
        criado=datetime.now(UTC),
        origem=OrigemTransacao.WHATSAPP_FOTO,
        vencimento=vencimento,
    )
    falta = proximo_faltando(pendencia)
    if falta is None:
        return pedir_confirmacao(
            telefone,
            pendencia.tipo,
            pendencia.valor,
            pendencia.categoria,
            pendencia.descricao,
            pendencia.origem,
            pendencia.vencimento,
        )

    pendencia.faltando = falta
    _manter_rascunho(telefone, pendencia)
    return _pergunta(pendencia, MOTIVOS_FOTO[falta])


async def baixar_imagem(dados_mensagem: dict) -> tuple[bytes, str]:
    """Pega a foto da mensagem: no próprio webhook, se a Evolution API manda o base64
    (WEBHOOK_BASE64=true), ou pedindo à Evolution API."""
    imagem_msg = dados_mensagem.get("message", {}).get("imageMessage", {})
    tipo_mime = (imagem_msg.get("mimetype") or "image/jpeg").split(";")[0].strip()

    conteudo = dados_mensagem.get("message", {}).get("base64")
    if not conteudo:
        url = (
            f"{settings.EVOLUTION_URL}/chat/getBase64FromMediaMessage/"
            f"{settings.INSTANCE_NAME}"
        )
        corpo = {"message": {"key": dados_mensagem.get("key", {})}}
        async with httpx.AsyncClient() as client:
            resposta = await client.post(
                url,
                json=corpo,
                headers={"apikey": settings.AUTHENTICATION_API_KEY},
                timeout=5.0,
            )
            resposta.raise_for_status()
            json_resposta = resposta.json()
        conteudo = json_resposta.get("base64")
        tipo_mime = json_resposta.get("mimetype") or tipo_mime

    if not conteudo:
        raise ValueError("Mensagem sem imagem")
    if conteudo.startswith("data:"):
        conteudo = conteudo.split(",", 1)[1]
    return base64.b64decode(conteudo), tipo_mime


async def enviar_mensagem(destinatario: str, texto: str):
    headers = {
        "apikey": settings.AUTHENTICATION_API_KEY,
        "Content-Type": "application/json",
    }

    numero = destinatario.split("@")[0] if "@" in destinatario else destinatario

    body = {"number": numero, "text": texto}

    # Tenta a URL configurada e alterna entre localhost e evolution-api para funcionar tanto localmente quanto no Docker
    urls = [f"{settings.EVOLUTION_URL}/message/sendText/{settings.INSTANCE_NAME}"]
    if "localhost" in settings.EVOLUTION_URL:
        urls.append(
            f"{settings.EVOLUTION_URL.replace('localhost', 'evolution-api')}/message/sendText/{settings.INSTANCE_NAME}"
        )
    elif "evolution-api" in settings.EVOLUTION_URL:
        urls.append(
            f"{settings.EVOLUTION_URL.replace('evolution-api', 'localhost')}/message/sendText/{settings.INSTANCE_NAME}"
        )

    async with httpx.AsyncClient() as client:
        for url in urls:
            try:
                response = await client.post(
                    url, json=body, headers=headers, timeout=10.0
                )
                response.raise_for_status()
                print(f"[Whatsapp] Resposta enviada com sucesso via {url}.")
                return
            except Exception as e:
                print(f"[Erro de envio] Falha ao enviar mensagem via {url}: {e}")
