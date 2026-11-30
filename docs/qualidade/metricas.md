# Resumo de QA e Métricas

Visão direta dos testes, critérios de aceite e métricas acumuladas das **Sprints 1 a 8** (atualizado em 30/11).

## Estado atual da suíte automatizada (CI `dev` — Run `46476034891`)

| Camada | Ferramenta | Resultado | Observação |
|---|---|---|---|
| **Backend** | `pytest` + PostgreSQL 16 + Valkey | **517 / 517** | Cobertura **95,0%** (7.272 statements, meta >= 70%); `ruff` limpo |
| **Frontend** | `vitest` + Testing Library + `tsc` + `vite` | **216 / 216** | 34 arquivos; `eslint` e `prettier` limpos |
| **E2E e Acessibilidade** | Playwright + `@axe-core/playwright` | **32 / 32** | Celular (360 px) e desktop; 0 falhas graves |
| **Segurança** | Bandit, Gitleaks e Trivy (`seguranca.yml`) | **Aprovado** | Sem segredos expostos ou alertas críticos |

Total no último CI aprovado em `dev`: **765 / 765 testes aprovados (100,0%)**.

## Métricas consolidadas do projeto (M1 a M6 — 126 issues)

| Métrica | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | Meta |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **M1 · Conclusão (%)** | 100% | 100% | 100% | 100% | 100% | 100% | 100% | **100%** | >= 80% |
| **M2 · Velocidade** | 13 | 22 | 17 | 23 | 9 | 12 | 7 | **4** | +/-20% |
| **M3 · Débito Técnico** | 25,0% | 31,8% | 20,0% | 12,5% | 45,5% | 61,1% | 69,4% | **0,0%** | <= 15% |
| **M4 · Defeitos (`bug`)** | 10 | 13 | 12 | 15 | 2 | 4 | 1 | **1** | Queda |
| **M5 · Aprovação Testes** | 80,0% | 85,7% | 91,3% | 94,1% | 100% | 100% | 100% | **100%** | >= 90% |
| **M6 · Cobertura Unit.** | 35,0% | 52,0% | 68,0% | 75,5% | 95,0% | 95,0% | 95,0% | **95,0%** | >= 70% |

## Resumo de QA por sprint (S1 a S8)

| Sprint | Escopo | Critérios (ok / parc. / falha / pend.) | Testes (Back / Front / E2E) | Situação atual |
|:---:|---|---|---|---|
| [**S1**](sprint-1/relatorio.md) | Cadastro, PIN, teclado, categorias, saldo e WCAG | 16 / 10 / 3 / 4 (33) | 20 / 35 / 30 | 9 bugs corrigidos na S2-S4 |
| [**S2**](sprint-2/relatorio.md) | WhatsApp texto, contas, pagamento, `/ws` e gráfico | 9 / 10 / 8 / 1 (28) | 20 / 41 / - | 13 bugs corrigidos na S3-S4 |
| [**S3**](sprint-3/relatorio.md) | Tour áudio (RF05), QR NFC-e/NFS-e (RF07), voz (RF21) | 4 / 6 / 4 / 2 (16) | 122 / 86 / - | 11 bugs corrigidos |
| [**S4**](sprint-4/relatorio.md) | Foto WhatsApp (RF14), resumo (RF24), fixas (RF26), parcelas (RF37) | 13 / 3 / 6 / 1 (23) | 307 / 132 / 32 | 15 bugs corrigidos |
| [**S5**](sprint-5/relatorio.md) | Acompanhante (RF06), áudio (RF13), fixo auto (RF18), saldo (RF23) | 12 / 2 / 0 / 2 (16) | 456 / 156 / 32 | Tela RF06 e selo Automático entregues; aberto #114 |
| [**S6**](sprint-6/relatorio.md) | Conta por foto (RF27), aviso (RF29), baixa (RF31), calendário (RF34), CDB (RF35) | 12 / 4 / 3 / 1 (20) | 471 / 154 / 32 | RF31 (#118/#119) corrigidos; RF36 no backlog pós-v1.0.0 |
| [**S7**](sprint-7/relatorio.md) | Biometria (RF02), desfazer 10 s (RF11), exportar PDF/CSV (RF38) | 5 / 2 / 1 / 1 (9) | 471 / 204 / 32 | Exportação no Extrato, acompanhante e filtros entregues |
| [**S8**](sprint-8/relatorio.md) | Release v1.0.0 (#38), RNF04 (#39), RNF05/LGPD (#40), QA final (#48) | Regressão final aprovada | 517 / 216 / 32 | `/privacidade`, Esqueci meu PIN, correções AA/360px e docs S8 entregues |

## Pendências acompanhadas pós-v1.0.0

- **Medição externa de áudio/latência (#114):** executar bateria de áudio com Whisper em servidor com modelo carregado e amostras de ruído/sotaques.
- **Reflexo imediato de pagamento antecipado (#117):** ajuste pontual no cálculo de saldo para contas pagas antes do vencimento.
- **Acompanhamento de rendimentos (RF36):** projeção de rendimento em investimentos priorizada para evolução pós-`v1.0.0`.

## Relatório de Métricas (Sprints 1 a 4 — PDF)

[Abrir ou baixar PDF (`Relatorio_Metricas_MDS_Sprints_1_4.pdf`)](../metricas/Relatorio_Metricas_MDS_Sprints_1_4.pdf)

<object data="../../metricas/Relatorio_Metricas_MDS_Sprints_1_4.pdf" type="application/pdf" width="100%" height="780">
  <p>Seu navegador não suporta visualização embutida de PDF. <a href="../../metricas/Relatorio_Metricas_MDS_Sprints_1_4.pdf">Clique aqui para abrir o PDF</a>.</p>
</object>
