# Relatório de QA — Sprint 8 (Regressão Final e Release `v1.0.0`)

Relatório referente à issue **#51** (`[S8] QA · Regressão final e ensaio da apresentação`), consolidando a regressão completa do **Vero** sobre a branch `dev` (`79b3fd9`) + entregas e correções da Sprint 8 (`#41`, `#42`, `#43`).

## 1. Resumo da suíte automatizada

| Camada | Ferramenta | Resultado | Observação |
| :--- | :--- | :--- | :--- |
| Backend (unitário e integração) | `pytest` + `ruff` | **493 passaram** (95,13% cobertura) | Mínimo exigido: 70% (`dev` `79b3fd9`, run `46417417185`) |
| Frontend (unitário e componentes) | `vitest` + `eslint` + `prettier` + `tsc` | **208 passaram** (34 arquivos) | Inclui testes de `/privacidade` e fluxo `"Esqueci meu PIN"` |
| End-to-End (360px e desktop) | `Playwright` | **32 passaram** (16,2 s) | Fluxos críticos validados em celular e desktop |
| Segurança (estática, segredos, deps) | `Bandit` + `Gitleaks` + `Trivy` | **Aprovado** | Workflow `Segurança` (`.github/workflows/seguranca.yml`) verde (`46417417121`) |
| Documentação | `mkdocs build --strict` | **Aprovado** | 0 erros e 0 avisos |

## 2. Fechamento das issues da Sprint 8

| Issue | Escopo | Status | Artefato / Entrega |
| :--- | :--- | :--- | :--- |
| **#41** | CI/CD · Implantação em produção (release `v1.0.0`) | Concluída | [Plano de release v1.0.0](release-v1.0.0.md) com pipeline GHCR, smoke test, rollback e release notes |
| **#42** | RNF04 · Teste de performance (assistente <= 5 s) | Concluída | [Relatório RNF04](relatorio-rnf04.md): extrator local 30/30 (`p95 = 0,094 ms`, max `0,150 ms`) + procedimento para foto/áudio |
| **#43** | RNF05 · Auditoria final de segurança e LGPD | Concluída | Tela pública `/privacidade`, links em `/cadastro`, `/boas-vindas` e `/inicio`, cookie `SameSite=Lax`/`Secure`, fluxo `"Esqueci meu PIN"` e [Auditoria RNF05](auditoria-seguranca-lgpd.md) |
| **#51** | QA · Regressão final e ensaio da apresentação | Concluída | Este relatório, [Matriz de rastreabilidade](rastreabilidade.md) e [Roteiro da apresentação](roteiro-apresentacao.md) |

## 3. Regressão funcional dos fluxos críticos

| Fluxo | Resultado | Evidência |
| :--- | :--- | :--- |
| Cadastro, login com PIN, biometria (WebAuthn) e recuperação (`Esqueci meu PIN`) | Aprovado | Testes backend + `Entrar.test.tsx` + `Cadastro.test.tsx` + E2E |
| Início (`/inicio`): saldo disponível, contas próximas, meta de saldo do mês e tour em áudio | Aprovado | `Inicio.test.tsx` + E2E |
| Contas a pagar (`/contas`): criar (simples/fixa/parcelada), marcar como paga, excluir, filtro de período e calendário | Aprovado | `Contas.test.tsx` + correções da S7 (`#189`–`#198`, PR `#199`) |
| Extrato (`/extrato`): abas por tipo, filtro por período (`todos`, `mes`, `datas`), edição/exclusão e exportação PDF/CSV | Aprovado | `Extrato.test.tsx`, `SeletorPeriodo.test.tsx` |
| Anotar gasto / entrada (`/anotar-gasto`, QR Code NFC-e, Desfazer 10 s) e assistente WhatsApp | Aprovado | `AnotarGasto.test.tsx`, extrator local 30/30 e testes de webhook verdes |
| Acompanhante (`/acompanhante`): convite, aceite, alternância persistente entre abas e revogação | Aprovado | `Acompanhante.test.tsx` + correções de sessão da S8 |
| Investimentos (`/investimentos`): cadastro, listagem e edição de CDB/renda fixa | Aprovado | `Investimentos.test.tsx`, PR `#208` integrado em `dev` |
| Privacidade (`/privacidade`): acesso público e autenticado em linguagem simples | Aprovado | `Privacidade.test.tsx` + build validado |

## 4. Pendências conhecidas (não bloqueantes para `v1.0.0`)

Para manter total transparência na entrega final, seguem os itens abertos no backlog fora do caminho crítico da `v1.0.0`:

- **RF36 (#37 — acompanhamento de rendimentos):** projeção/rendimento acumulado em investimentos permanece pendente para evolução pós-`v1.0.0` (registrado desde a QA da S6).
- **#181 e #182** (baixa de conta a pagar pelo assistente — RF31): correção já submetida no PR **#214**, aguardando revisão/merge.
- **#177 e #187:** ajustes pontuais priorizados para pós-`v1.0.0`.
- **Medição externa RNF04 (foto/áudio):** executar `scripts/medir-rnf04.py` e `backend/scripts/medir_rnf04_audio.py` no servidor com `AI_API_KEY` e modelo Whisper carregados.

## 5. Parecer final de QA

Com **733 testes automatizados passando** (493 backend, 208 frontend, 32 E2E), **95,13% de cobertura no backend**, workflow `Segurança` verde, correções de bugs/acessibilidade AA aplicadas, política de privacidade publicada e documentação coerente com o código, **o Vero está aprovado para a release `v1.0.0` e para a apresentação final**.
