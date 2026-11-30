"""Regras de cadastro e consulta de investimentos (RF35)."""

import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.modulos.investimentos.esquemas import (
    InvestimentoCadastroEntrada,
    InvestimentoEdicaoEntrada,
)
from app.modulos.investimentos.modelos import Investimento

# Campos que podem ficar vazios: mandar null apaga o banco ou o vencimento. Nos outros,
# null é tratado como "não mudou".
CAMPOS_QUE_ACEITAM_VAZIO = {"instituicao", "vence_em"}


def cadastrar(
    sessao: Session, usuario_id: uuid.UUID, dados: InvestimentoCadastroEntrada
) -> Investimento:
    investimento = Investimento(usuario_id=usuario_id, **dados.model_dump())
    sessao.add(investimento)
    sessao.commit()
    sessao.refresh(investimento)
    return investimento


def editar(
    sessao: Session,
    usuario_id: uuid.UUID,
    investimento_id: uuid.UUID,
    dados: InvestimentoEdicaoEntrada,
) -> Investimento | None:
    """RF35 (#207): corrige um investimento da pessoa. None se ele não for dela.

    O investimento com as mudanças é validado como um cadastro novo; se algo não
    estiver certo, sobe o ValidationError com o campo e a mensagem.
    """
    investimento = sessao.scalar(
        select(Investimento).where(
            Investimento.id == investimento_id,
            Investimento.usuario_id == usuario_id,
        )
    )
    if investimento is None:
        return None

    atual = {
        campo: getattr(investimento, campo)
        for campo in InvestimentoCadastroEntrada.model_fields
    }
    mudancas = {
        campo: valor
        for campo, valor in dados.model_dump(exclude_unset=True).items()
        if valor is not None or campo in CAMPOS_QUE_ACEITAM_VAZIO
    }
    validado = InvestimentoCadastroEntrada.model_validate(atual | mudancas)

    for campo, valor in validado.model_dump().items():
        setattr(investimento, campo, valor)
    sessao.commit()
    sessao.refresh(investimento)
    return investimento


def listar(sessao: Session, usuario_id: uuid.UUID) -> list[Investimento]:
    """Investimentos do usuário, da aplicação mais recente para a mais antiga."""
    comando = (
        select(Investimento)
        .where(Investimento.usuario_id == usuario_id)
        .order_by(Investimento.aplicado_em.desc(), Investimento.criado_em.desc())
    )
    return list(sessao.scalars(comando))
