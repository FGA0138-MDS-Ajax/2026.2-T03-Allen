# Resumo de QA e Métricas

Visão direta dos testes, critérios de aceite e métricas acumuladas das **Sprints 1 a 7** (atualizado em 30/11).

## Estado atual da suíte automatizada

| Camada | Ferramenta | Resultado | Observação |
|---|---|---|---|
| **Backend** | `pytest` + PostgreSQL 16 + Valkey | **471 / 471** | Cobertura **95,00%** (meta >= 70%); `ruff` limpo |
| **Frontend** | `vitest` + Testing Library + `tsc` + `vite` | **204 / 204** | 33 arquivos; `eslint` e `prettier` limpos |
| **E2E e Acessibilidade** | Playwright + `@axe-core/playwright` | **32 / 32** | Celular (360 px) e desktop; 0 falhas graves |
| **Segurança** | Bandit, Gitleaks e Trivy (CI) | **Aprovado** | Sem segredos expostos ou alertas críticos |

## Resumo de QA por sprint (S1 a S7)

| Sprint | Escopo | Critérios (ok / parc. / falha / pend.) | Testes (Back / Front / E2E) | Situação atual |
|:---:|---|---|---|---|
| [**S1**](sprint-1/relatorio.md) | Cadastro, PIN, teclado, categorias, saldo e WCAG | 16 / 10 / 3 / 4 (33) | 20 / 35 / 30 | 9 bugs corrigidos na S2-S4 |
| [**S2**](sprint-2/relatorio.md) | WhatsApp texto, contas, pagamento, `/ws` e gráfico | 9 / 10 / 8 / 1 (28) | 20 / 41 / - | 13 bugs corrigidos na S3-S4 |
| [**S3**](sprint-3/relatorio.md) | Tour áudio (RF05), QR NFC-e/NFS-e (RF07), voz (RF21) | 4 / 6 / 4 / 2 (16) | 122 / 86 / - | 11 bugs corrigidos; falta teste em aparelho real |
| [**S4**](sprint-4/relatorio.md) | Foto WhatsApp (RF14), resumo (RF24), fixas (RF26), parcelas (RF37) | 13 / 3 / 6 / 1 (23) | 307 / 132 / 32 | 15 bugs corrigidos; RNF04 real e teste com idoso pendentes |
| [**S5**](sprint-5/relatorio.md) | Acompanhante (RF06), áudio (RF13), fixo auto (RF18), saldo (RF23) | 12 / 2 / 0 / 2 (16) | 456 / 156 / 32 | Tela RF06 e selo Automático entregues; falta RNF04 (#114) |
| [**S6**](sprint-6/relatorio.md) | Conta por foto (RF27), aviso (RF29), baixa (RF31), calendário (RF34), CDB (RF35) | 12 / 4 / 3 / 1 (20) | 471 / 154 / 32 | Calendário 48 px, WCAG 2.5.3 e tela RF35 entregues; abertos #118 e #119 |
| [**S7**](sprint-7/relatorio.md) | Biometria (RF02), desfazer 10 s (RF11), exportar PDF/CSV (RF38) | 5 / 2 / 1 / 1 (9) | 471 / 163 / 32 | Exportação no Extrato, acompanhante e filtros entregues (204 front) |

## Pendências abertas para a Sprint 8

- **Bugs funcionais (3):** baixa no WhatsApp com frases naturais como `"paguei a luz"` (#118), classificação de `"paguei a conta"` como Saúde (#119) e reflexo imediato no saldo ao pagar conta antecipadamente (#117).
- **Desempenho e medições reais (2):** latência <= 5 s em áudio com Whisper (#114) e bateria final RNF04 de fotos e áudios (#39).
- **Segurança, LGPD e lançamento (3):** auditoria final RNF05 (#40), regressão final e teste com usuário idoso (#48) e deploy `v1.0.0` (#38).

## Relatório de Métricas (Sprints 1 a 4 — PDF)

[Abrir ou baixar PDF (`Relatorio_Metricas_MDS_Sprints_1_4.pdf`)](../metricas/Relatorio_Metricas_MDS_Sprints_1_4.pdf)

<object data="../../metricas/Relatorio_Metricas_MDS_Sprints_1_4.pdf" type="application/pdf" width="100%" height="780">
  <p>Seu navegador não suporta visualização embutida de PDF. <a href="../../metricas/Relatorio_Metricas_MDS_Sprints_1_4.pdf">Clique aqui para abrir o PDF</a>.</p>
</object>
