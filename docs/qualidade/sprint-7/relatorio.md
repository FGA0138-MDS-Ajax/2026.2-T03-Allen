# Relatório de QA da Sprint 7

Período planejado: 18/11–22/11 · Validação em 29/11 · Responsável: QA · Commit: `e727d3f` (`dev`)

## Resumo

Os três cartões de feature da Sprint 7 (**#38 RF02**, **#39 RF11** e **#40 RF38**) estão fechados e integrados na `dev`, com toda a suíte automatizada verde no CI ([run 46328061991](https://github.com/beatrizbranfb/Vero/actions/runs/46328061991)): **471 testes no backend** (95,00% de cobertura), **163 no frontend** (27 arquivos) e **32 no E2E** (Playwright, 360 px e desktop).

**RF02 (biometria)** e **RF11 (desfazer em 10 s)** estão sólidos de ponta a ponta. Após a correção do PR #173 (`#172`), a biometria valida criptograficamente a assinatura WebAuthn no servidor, guarda apenas a chave pública e o contador (sem digital nem foto no servidor), usa desafio único no Valkey e mantém o PIN sempre disponível. O botão **Desfazer (10s)** pausa a contagem durante interação por mouse, foco ou toque (WCAG 2.2.1), remove a transação na API e recalcula o saldo.

Por outro lado, a sprint **não passa integralmente no aceite** por um problema recorrente de processo — agora na **4ª sprint seguida** (S4 RF37, S5 RF06, S6 RF35 e S7 RF38):

- **RF38 (exportar resumo) só existe na API:** a geração de PDF e CSV (`GET /api/v1/resumo/exportar`) está bem implementada e testada no backend (17 testes), mas **não há nenhum botão ou fluxo no frontend** para a pessoa idosa baixar o arquivo (#201).
- **RF38 não respeita o perfil de acompanhante (RF06):** `backend/app/modulos/resumo/router.py` usa `usuario_atual` em vez de `acesso_aos_dados`. Quando um familiar acompanhando um titular solicita a exportação, recebe os próprios dados em vez dos dados do titular (#202).
- **Biometria sem opção posterior (RF02):** se a pessoa tocar em *"Agora não"* na oferta única após o primeiro login, não existe nenhuma tela ou configuração para ativar/desativar a biometria depois (#203).

Também continuam pendentes o ambiente de **staging** e o **2º teste com pessoa idosa real** (preparado no [roteiro do 2º teste com usuário](roteiro-2o-teste-usuario.md), com comparação direta com a [Sprint 4](../sprint-4/roteiro-teste-usuario.md)).

Foram **3 novas issues registradas** nesta QA (#201–#203).

## Números

| Verificação | Resultado |
|---|---|
| Critérios de aceite da S7 (9) | 5 ✅ · 2 ⚠️ · 1 ❌ · 1 ⏳ ([detalhes](validacao-criterios.md)) |
| Backend (`pytest`, Postgres 16 e Valkey no CI `46328061991`) | **471/471**, cobertura **95,00%**, `ruff` limpo (21 testes em `test_biometria.py` e 17 em `test_resumo_exportado.py`) |
| Frontend (`vitest`, ESLint, Prettier, `tsc`, `vite build`) | **163/163** em 27 arquivos (local + CI `46328061991`), incluindo 20 testes de biometria (RF02) e 5 de confirmação/desfazer (RF11) |
| Regressão S1–S6, E2E (Playwright, 360 px e desktop no CI) | **32/32** (15,3 s) |
| Segurança (workflow `Segurança` no CI `46328061928`) | Passou |
| 2º teste com pessoa idosa real | ⏳ [roteiro](roteiro-2o-teste-usuario.md) pronto para execução e comparação com a S4 |

## Situação dos cartões da Sprint 7

| Cartão | Issue | Situação na QA |
|---|---|---|
| RF02 · Acesso por biometria | #38 fechada | ✅ Fluxo WebAuthn completo (back + front), PIN mantido como alternativa e só chave pública salva no servidor. Documentação formal na auditoria LGPD ⏳ (#43); melhoria para reativar depois em #203 |
| RF11 · Botão de desfazer transação (10 s) | #39 fechada | ✅ Botão aparece por 10 s junto à confirmação (RF20), pausa na interação (WCAG 2.2.1), apaga o registro e recalcula o saldo |
| RF38 · Exportar resumo financeiro | #40 fechada | ❌ API completa em PDF e CSV (17 testes), mas sem botão/interface no frontend (#201) e sem suporte ao token de acompanhante (#202) |

## Acompanhamento dos defeitos da inspeção e das S5–S6

Evolução dos defeitos registrados nas sprints anteriores até o commit `e727d3f`:

| Origem | Resolvidos na `dev` | Em PR aberto | Ainda abertos sem PR |
|---|---|---|---|
| Sprint 5 (#175–#177) | #175 (PR #179, tela RF06), #176 (PR #180, selo Automático RF18) | — | #177 (medição real RNF04 áudio com Whisper) |
| Sprint 6 (#37, #181–#185) | #184 (PR #188, alvo 48 px no calendário), #185 (PR #200, WCAG 2.5.3 em "Marcar como paga") | — | #37 (RF36 rendimentos), #181 (RF31 "paguei a luz" duplica no saldo — **alta**), #182 ("paguei a conta" vira Saúde), #183 (tela RF35 investimentos) |
| Auditoria exploratória das telas (#187, #189–#198) | — | #189–#198 (PR #199: gráfico com contas, filtros de período e correções no Início/Extrato/Contas) | #187 (conta paga antecipadamente só reflete no mês de vencimento) |
| Sprint 7 (#201–#203) | — | — | #201 (tela RF38), #202 (RF38 com acompanhante), #203 (ativar/desativar biometria depois) |

## Issues registradas na QA da Sprint 7

| Issue | Gravidade | Stack | Resumo |
|---|---|---|---|
| #201 | Média | front-end | RF38: sem botão/fluxo na interface web para exportar o resumo em PDF ou CSV |
| #202 | Média | back-end | RF38: `/api/v1/resumo/exportar` usa `usuario_atual` em vez de `acesso_aos_dados` (acompanhante exporta os próprios dados) |
| #203 | Baixa | front-end | RF02: sem opção para ativar ou desativar a biometria depois de escolher "Agora não" na primeira entrada |

## Processo

- **Quarta sprint seguida com cartão fechado sem interface web:** RF37 (S4, #134), RF06 (S5, #175), RF35 (S6, #183) e agora RF38 (S7, #201). Como já apontado na S6, cartões cujo critério cita *"disponibilizar opção/botão"* ou *"exibir lista"* não devem ser dados como concluídos apenas com a rota da API.
- **Promoção `dev` → `main`:** o PR #178 segue aberto; convém promover a `dev` após fechar os itens críticos da S6/S7 para alinhar os badges do README e preparar o congelamento da Sprint 8 (#41).

## O que ficou para a Sprint 8 (pré-release)

- Prioridade alta: corrigir **#181** (saldo duplicado ao responder "paguei a luz") e aprovar/mergear o **PR #199** (#189–#198).
- Entregar as interfaces pendentes com API pronta: **#201** (botão exportar PDF/CSV do RF38), **#183** (tela de investimentos RF35) e corrigir **#202** (acompanhante na exportação).
- Consolidar na auditoria **RNF05 (#43)** a documentação de WebAuthn (apenas chave pública no servidor), envio de imagens à Anthropic e política de privacidade em linguagem simples.
- Executar o **RNF04 (#42 e #177)** em ambiente com Whisper e `AI_API_KEY` reais.
- Realizar o **2º teste com pessoa idosa real** ([roteiro](roteiro-2o-teste-usuario.md)) em HTTPS antes da apresentação final.
