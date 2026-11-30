# Sprint 5: validação dos critérios de aceite

Ambiente: `dev` em `dd9a78a` · Execução automatizada no CI ([run 46311459943](https://github.com/beatrizbranfb/Vero/actions/runs/46311459943)) + execução local do frontend (`vitest` e `vite build`) e inspeção de código · Data: 29/11

Legenda: ✅ passou · ⚠️ passou em parte (lacuna registrada) · ⏳ depende de ambiente/medição externa ao Windows local

## RF06 · Perfil de acompanhante (#28)

| # | Critério | Status | Observação |
|---|---|---|---|
| 1 | Idoso convida o acompanhante (pelo celular) e **autoriza** explicitamente | ⚠️ | Backend completo (`0014_tbl_acompanhamento.py`, rotas em `identidade/router.py`); falta a tela no frontend para o idoso convidar/autorizar |
| 2 | Acompanhante pode visualizar, editar e registrar transações | ✅ | Validado em `test_acompanhante_acesso.py` (com token com `id_titular` e restrição para desfazer/apagar apenas os próprios lançamentos) |
| 3 | Idoso pode revogar o acesso a qualquer momento | ⚠️ | Rota e serviço validados no backend (`test_listar_acompanhantes.py` / `test_acompanhante_acesso.py`); falta botão na interface web |
| 4 | Registro de quem fez cada alteração (auditoria) | ✅ | Tabela `tblAuditoria` (`0015_tbl_auditoria.py` e `nucleo/auditoria.py`), verificada nos testes |
| 5 | **Testes de autorização:** acompanhante não acessa dados de outros usuários | ✅ | 33 testes passando em `test_acompanhante_acesso.py` e `test_listar_acompanhantes.py` |

## RF13 · Assistente: processamento de áudio (#29)

| # | Critério | Status | Observação |
|---|---|---|---|
| 1 | Áudio → transcrição → mesmo parser do RF12 (reutilizar, não duplicar) | ✅ | `assistente/audio.py` transcreve com `AdaptadorWhisper` e encaminha direto para `processar_texto_mensagem` (`extrator.py`); 20 testes passando em `test_assistente_rf13_audio.py` |
| 2 | Resposta em ≤ 5 s (RNF04), medida | ⏳ | Script pronto em `backend/scripts/medir_rnf04_audio.py`, porém sem execução no ambiente local sem container/Whisper |
| 3 | Funciona com sotaques e ruído de fundo razoável; conjunto de áudios de teste | ⏳ | Há 3 áudios de fixture em `backend/tests/fixtures/audios/` (`gasto_curto.ogg`, `gasto_ruido.ogg`, `audio_longo.ogg`); falta rodar medição real e ampliar amostra de sotaques |
| 4 | Áudio descartado após o processamento (LGPD) | ✅ | Revisão de código em `assistente/audio.py` e `medir_rnf04_audio.py`: bytes ficam apenas em memória e são descartados após a transcrição |

## RF18 · Lançamento recorrente automático de gastos fixos (#30)

| # | Critério | Status | Observação |
|---|---|---|---|
| 1 | Gastos fixos (do RF26) lançados automaticamente no saldo, na data definida | ✅ | `transacoes.lancar_gastos_fixos` agendado no Celery Beat (`00:10` `America/Sao_Paulo`), marca a conta como paga e cria a do mês seguinte |
| 2 | Job idempotente: rodar duas vezes não duplica o lançamento | ✅ | `idConta` único em `tblTransacao` + `with_for_update(skip_locked=True)`; 17 testes passando em `test_lancamento_recorrente.py` |
| 3 | Usuário vê o lançamento no histórico, marcado como `"automático"`, e pode editar ou excluir | ⚠️ | Edição e exclusão (`PATCH`/`DELETE /api/v1/transacoes/{id}`) funcionam sem recriar o lançamento; falta exibir a etiqueta `"automático"` em `frontend/src/pages/Extrato/Extrato.tsx` para `origem === "recorrente"` |

## RF23 · Assistente mostra a situação financeira (#31)

| # | Critério | Status | Observação |
|---|---|---|---|
| 1 | Perguntas como `"quanto eu tenho?"`, `"qual meu saldo?"` → resposta com o disponível do mês | ✅ | Reconhece variações sem confundir com mensagens de lançamento com valor (10 testes passando em `test_assistente_rf23.py`) |
| 2 | Mesmo cálculo do RF19 (mesma função no back-end) | ✅ | Chama `servico_transacoes.resumir_mes`, garantindo consistência com o painel web |
| 3 | Resposta curta e em linguagem simples | ✅ | Ex.: `"Você tem *R$ 50,00* disponíveis neste mês."` e `"Neste mês, faltam *R$ 25,00* para cobrir suas despesas."` |
