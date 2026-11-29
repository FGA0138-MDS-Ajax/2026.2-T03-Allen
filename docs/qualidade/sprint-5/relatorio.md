# Relatório de QA da Sprint 5

Período planejado: 04/11–08/11 · Validação em 29/11 · Responsável: QA · Commit: `dd9a78a` (`dev`)

## Resumo

Os quatro cartões de feature da Sprint 5 (#28–#31) estão fechados e integrados na `dev`, com toda a suíte automatizada passando no CI (`46311459943`): **456 testes no backend**, **156 no frontend** e **32 no E2E**.

No backend, as regras de negócio, o isolamento de dados e os testes estão sólidos — com destaque para os **33 testes de acesso e auditoria do perfil de acompanhante (RF06)**, a reutilização do parser do RF12 pelo fluxo de áudio (RF13) com descarte dos bytes em memória, a idempotência do lançamento automático de gastos fixos (RF18) e a consulta de saldo pelo mesmo cálculo do RF19 no WhatsApp (RF23).

Ainda existem **duas lacunas de ponta a ponta no frontend** e **uma medição pendente em ambiente com Whisper**:

- **RF06 sem interface web:** a API de convite, autorização, revogação e auditoria do acompanhante está pronta no backend, mas ainda não há telas no frontend para o idoso autorizar/revogar ou para o acompanhante alternar para a conta do titular.
- **Rótulo `"automático"` no Extrato (RF18):** o backend grava e retorna `origem: "recorrente"`, porém o `Extrato.tsx` ainda não exibe a indicação visual `"automático"` para esses lançamentos.
- **Medição real do RNF04 para áudio (RF13):** o script `backend/scripts/medir_rnf04_audio.py` e 3 arquivos de áudio de exemplo estão prontos, mas a latência real (`p95 <= 5 s`) com o modelo Whisper e áudios variados ainda precisa ser medida no ambiente Docker/staging.

## Números

| Verificação | Resultado |
|---|---|
| Critérios de aceite (16) | 12 ✅ · 2 ⚠️ · 2 ⏳ na `dev` ([detalhes](validacao-criterios.md)) |
| RNF04, áudio em até 5 s (`p95`) | ⏳ script `backend/scripts/medir_rnf04_audio.py` e 3 áudios de fixture prontos; falta medição em staging/Docker com Whisper carregado |
| Regressão S1–S4, E2E (Playwright, 360 px e desktop) | 32/32 no CI (`46311459943`) |
| Backend (`pytest`, Postgres 16 e Valkey no CI) | 456/456 no CI (sendo 80 testes específicos da S5: 33 RF06, 20 RF13, 17 RF18, 10 RF23) |
| Frontend (`vitest`, build `tsc -b && vite build`) | 156/156 em 25 arquivos (rodado localmente e no CI); build em 2,00 s |

## Situação dos cartões

| Cartão | Issue | Situação na QA |
|---|---|---|
| RF06 · Perfil de acompanhante | #28 fechada | ⚠️ Backend completo (convite, autorização, revogação, auditoria e 33 testes de isolamento); falta interface web no frontend |
| RF13 · Áudio no WhatsApp | #29 fechada | ⚠️ Fluxo completo reutilizando parser do RF12 e descartando áudio (LGPD), 20 testes passando; falta medição real do RNF04 (`<= 5 s`) com Whisper e mais sotaques/ruído |
| RF18 · Lançamento recorrente automático | #30 fechada | ⚠️ Job diário idempotente (`idConta` único + `SKIP LOCKED`), 17 testes passando; no `Extrato.tsx` falta exibir o rótulo `"automático"` para `origem === "recorrente"` |
| RF23 · Situação financeira no WhatsApp | #31 fechada | ✅ Consulta o mesmo `resumir_mes` do RF19, responde em linguagem simples e preserva pendência de lançamento (10 testes) |

## Testes de permissão do acompanhante (RF06)

Validados por inspeção e execução no CI (`backend/tests/test_acompanhante_acesso.py` e `tests/test_listar_acompanhantes.py`, **33 testes passando**):

- **Isolamento entre usuários:** tentativa de acesso sem vínculo ativo ou a dados de terceiro é bloqueada (403/404).
- **Escopo de ações:** acompanhante autorizado visualiza, registra e edita transações do titular, e só pode desfazer/apagar lançamentos criados por ele mesmo (RF11, PR #168).
- **Revogação imediata e auditoria:** titular revoga a qualquer momento; alterações ficam registradas em `tblAuditoria` (`0015_tbl_auditoria.py`).

## O que ficou para a próxima sprint

- Implementar as telas no frontend para convidar/autorizar/revogar acompanhante (RF06).
- Exibir a marcação `"automático"` nos itens com `origem === "recorrente"` em `frontend/src/pages/Extrato/Extrato.tsx` (RF18).
- Executar `python backend/scripts/medir_rnf04_audio.py` no container/staging com o modelo Whisper carregado e ampliar o conjunto de áudios de teste com diferentes sotaques e ruído de fundo (RF13 / RNF04).
