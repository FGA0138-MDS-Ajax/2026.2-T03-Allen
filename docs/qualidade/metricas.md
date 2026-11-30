# Resumo de QA e Métricas

Visão direta dos testes, critérios de aceite e métricas acumuladas das **Sprints 1 a 7** (atualizado em 30/11).

## Estado atual da suíte automatizada

| Camada | Ferramenta | Resultado atual | Observação |
|---|---|---|---|
| **Backend** | `pytest` + PostgreSQL 16 + Valkey | **471 / 471** | Cobertura **95,00%** (meta: ≥ 70%); `ruff` limpo |
| **Frontend** | `vitest` + Testing Library + `tsc` + `vite build` | **204 / 204** (33 arquivos) | `eslint` e `prettier` limpos |
| **E2E e Acessibilidade** | Playwright + `@axe-core/playwright` | **32 / 32** | Celular (360 px) e desktop; 0 violações críticas/sérias |
| **Segurança** | Bandit · Gitleaks · Trivy (CI) | **Verde** | Sem segredos expostos ou alertas críticos |

## Resumo de QA por sprint (S1 a S7)

| Sprint | Escopo validado | Critérios na QA | Suíte no fechamento (Back / Front / E2E) | Bugs abertos na QA | Situação atual | Detalhes |
|:---:|---|---|---|---|---|---|
| **S1** | Cadastro, PIN, teclado numérico, categorias, saldo e acessibilidade base | 16 ✅ · 10 ⚠️ · 3 ❌ · 4 ⏳ (33) | 20 / 35 / 30 | 9 | Corrigidos na S2–S4 | [Relatório](sprint-1/relatorio.md) |
| **S2** | WhatsApp texto, contas a pagar, pagamento, tempo real (`/ws`) e gráfico | 9 ✅ · 10 ⚠️ · 8 ❌ · 1 ⏳ (28) | 20 / 41 / — | 13 | Corrigidos na S3–S4 | [Relatório](sprint-2/relatorio.md) |
| **S3** | Tour em áudio (RF05), QR Code NFC-e/NFS-e (RF07), confirmação (RF20) e voz (RF21) | 4 ✅ · 6 ⚠️ · 4 ❌ · 2 ⏳ (16) | 122 / 86 / — | 11 | Corrigidos (falta teste em aparelho real) | [Relatório](sprint-3/relatorio.md) |
| **S4** | Fotos no WhatsApp (RF14), resumo proativo (RF24), contas fixas (RF26), avisos (RF28), parcelas (RF37) | 13 ✅ · 3 ⚠️ · 6 ❌ · 1 ⏳ (23) | 307 / 132 / 32 | 15 | Todos corrigidos; RNF04 real e teste com idoso pendentes | [Relatório](sprint-4/relatorio.md) |
| **S5** | Acompanhante (RF06), áudio WhatsApp (RF13), gasto fixo automático (RF18), saldo WhatsApp (RF23) | 12 ✅ · 2 ⚠️ · 0 ❌ · 2 ⏳ (16) | 456 / 156 / 32 | 3 | Tela RF06 e selo `Automático` entregues; resta medição RNF04 (#114) | [Relatório](sprint-5/relatorio.md) |
| **S6** | Conta por foto (RF27), aviso antecipado (RF29), baixa no WhatsApp (RF31), calendário (RF34), investimentos (RF35) | 12 ✅ · 4 ⚠️ · 3 ❌ · 1 ⏳ (20) | 471 / 154 / 32 | 5 | Calendário 48 px, WCAG 2.5.3 e tela RF35 entregues; abertos #118 e #119 | [Relatório](sprint-6/relatorio.md) |
| **S7** | Biometria WebAuthn (RF02), desfazer 10 s (RF11), exportar PDF/CSV (RF38) e regressão S1–S6 | 5 ✅ · 2 ⚠️ · 1 ❌ · 1 ⏳ (9) | 471 / 163 / 32 | 3 | Exportação no Extrato + suporte a acompanhante + filtros de período entregues (204 testes no front) | [Relatório](sprint-7/relatorio.md) |

## Pendências abertas para a Sprint 8

- **Bugs funcionais (3):** baixa no WhatsApp com frases naturais como `"paguei a luz"` (#118), classificação de `"paguei a conta"` como Saúde (#119) e reflexo imediato no saldo ao pagar conta antecipadamente (#117).
- **Desempenho e medições reais (2):** latência ≤ 5 s em áudio com Whisper (#114) e bateria final RNF04 de fotos/áudios (#39).
- **Segurança, LGPD e lançamento (3):** auditoria final RNF05 (#40), regressão final + teste com usuário idoso (#48) e deploy `v1.0.0` (#38).

## Relatório de Métricas (Sprints 1 a 4 — PDF)

[Abrir ou baixar PDF (`Relatorio_Metricas_MDS_Sprints_1_4.pdf`)](../metricas/Relatorio_Metricas_MDS_Sprints_1_4.pdf)

<object data="../../metricas/Relatorio_Metricas_MDS_Sprints_1_4.pdf" type="application/pdf" width="100%" height="780">
  <p>Seu navegador não suporta visualização embutida de PDF. <a href="../../metricas/Relatorio_Metricas_MDS_Sprints_1_4.pdf">Clique aqui para abrir o PDF</a>.</p>
</object>
