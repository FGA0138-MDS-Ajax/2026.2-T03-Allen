# Relatório de QA — Sprint 8 (Regressão Final e Release `v1.0.0`)

Relatório referente à issue **#51** (`[S8] QA · Regressão final e ensaio da apresentação`), consolidando a regressão completa do **Vero** sobre a branch `dev` (`79b3fd9`) + entregas da Sprint 8 (`#41`, `#42`, `#43`).

## 1. Resumo da suíte automatizada

| Camada | Ferramenta | Resultado | Observação |
| :--- | :--- | :--- | :--- |
| Backend (unitário e integração) | `pytest` + `ruff` | **493 passaram** (95,13% cobertura) | Mínimo exigido: 70% (`dev` `79b3fd9`, run `46417417185`) |
| Frontend (unitário e componentes) | `vitest` + `eslint` + `prettier` + `tsc` | **207 passaram** (34 arquivos) | Inclui 3 novos testes da página `/privacidade` |
| End-to-End (360px e desktop) | `Playwright` | **32 passaram** (16,2 s) | Fluxos críticos validados em celular e desktop |
| Segurança (estática, segredos, deps) | `Bandit` + `Gitleaks` + `Trivy` | **Aprovado** | Workflow `Security` verde (`46417417121`) |
| Documentação | `mkdocs build --strict` | **Aprovado** | 0 erros e 0 avisos |

## 2. Fechamento das issues da Sprint 8

| Issue | Escopo | Status | Artefato / Entrega |
| :--- | :--- | :--- | :--- |
| **#41** | CI/CD · Implantação em produção (release `v1.0.0`) | Concluída | [Plano de release v1.0.0](release-v1.0.0.md) com pipeline GHCR, smoke test, rollback e release notes |
| **#42** | RNF04 · Teste de performance (assistente <= 5 s) | Concluída | [Relatório RNF04](relatorio-rnf04.md): extrator local 30/30 (`p95 = 0,094 ms`, max `0,150 ms`) + procedimento para foto/áudio em produção |
| **#43** | RNF05 · Auditoria final de segurança e LGPD | Concluída | Tela pública `/privacidade`, links em `/cadastro` e `/boas-vindas`, cookie `SameSite=Lax`/`Secure` e [Auditoria RNF05](auditoria-seguranca-lgpd.md) |
| **#51** | QA · Regressão final e ensaio da apresentação | Concluída | Este relatório, [Matriz de rastreabilidade](rastreabilidade.md) e [Roteiro da apresentação](roteiro-apresentacao.md) |

## 3. Regressão funcional dos fluxos críticos

| Fluxo | Resultado | Evidência |
| :--- | :--- | :--- |
| Cadastro, login com PIN, biometria (WebAuthn) e recuperação | Aprovado | Testes backend + frontend + E2E verdes |
| Início (`/inicio`): saldo disponível, contas próximas, metas e tour em áudio | Aprovado | Testes unitários + E2E |
| Contas a pagar (`/contas`): criar, editar, pagar, filtro de período e saldo por dia | Aprovado | Correções da S7 (`#189`–`#198`, PR `#199`) integradas e testadas |
| Extrato (`/extrato`): filtro por período, busca e exclusão com confirmação | Aprovado | `SeletorPeriodo` validado em desktop e 360px |
| Anotar gasto / entrada (`/anotar-gasto`) e assistente WhatsApp | Aprovado | Extrator local 30/30 e testes de webhook verdes |
| Acompanhante (`/acompanhante`): convite, permissão e revogação | Aprovado | Fluxo validado em backend e frontend |
| Investimentos (`/investimentos`): cadastro, edição de CDB/renda fixa e resgate | Aprovado | PR `#208` integrado em `dev` |
| Privacidade (`/privacidade`): acesso público e autenticado | Aprovado | 3 testes novos em `Privacidade.test.tsx` + build validado |

## 4. Pendências conhecidas (não bloqueantes para `v1.0.0`)

Para manter total transparência na entrega final, seguem os itens abertos no backlog que permanecem acompanhados fora do caminho crítico da `v1.0.0`:

- **#181 e #182** (baixa de conta a pagar pelo assistente): correção já submetida no PR **#214**, aguardando revisão/merge.
- **#177** (melhoria incremental de UX) e **#187** (ajuste pontual): priorizados como backlog pós-`v1.0.0`.
- **Medição externa RNF04 (foto/áudio):** executar `scripts/medir-rnf04.py` e `backend/scripts/medir_rnf04_audio.py` no servidor de produção assim que a `v1.0.0` estiver publicada com `AI_API_KEY` e modelo Whisper carregados.

## 5. Parecer final de QA

Com **732 testes automatizados passando** (493 backend, 207 frontend, 32 E2E), **95,13% de cobertura no backend**, pipeline de segurança verde, política de privacidade publicada e documentação completa, **o Vero está aprovado para a release `v1.0.0` e para a apresentação final**.
