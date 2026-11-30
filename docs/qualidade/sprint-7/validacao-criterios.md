# Sprint 7: validação dos critérios de aceite

Ambiente: `dev` em `e727d3f` · Execução automatizada no CI ([run 46328061991](https://github.com/beatrizbranfb/Vero/actions/runs/46328061991): Backend 471/471 com 95,00% de cobertura, Frontend 163/163, E2E Playwright 32/32) + execução local do frontend (`vitest`) e inspeção de código (ainda não há ambiente de staging) · Data: 29/11

Legenda: ✅ passou · ❌ falhou (issue aberta) · ⚠️ passou em parte (issue aberta) · ⏳ depende de auditoria/ambiente externo

## RF02 · Acesso por biometria (#38)

| # | Critério | Status | Issue / observação |
|---|---|---|---|
| 1 | Login por biometria do aparelho (WebAuthn/passkeys em app web), sem armazenar a digital ou o rosto no servidor | ✅ | Verificação criptográfica real no servidor (`biometria.py`, PR #173): valida assinatura, origem, `rp_id`, `user_verification`, `sign_count` e desafio único no Valkey (TTL 5 min). Grava apenas `{ public_key, sign_count }` em `credencialWebAuthn`; 21 testes em `test_biometria.py` e 20 no frontend (`biometria.test.ts` e `Entrar.test.tsx`). Melhoria registrada: permitir ativar/desativar depois caso o usuário clique em "Agora não" na primeira oferta (#203) |
| 2 | PIN continua disponível como alternativa | ✅ | Em `Entrar.tsx`, o formulário de celular + PIN de 4 números permanece sempre visível mesmo com biometria ativa, e qualquer falha ou cancelamento mantém o PIN pronto para uso (`Entrar.test.tsx`) |
| 3 | O RNF05 cita "dados biométricos": com WebAuthn, o servidor guarda só a chave pública. Documentar isso na auditoria LGPD | ⏳ | A regra técnica está garantida e coberta por `test_registro_guarda_so_a_chave_publica_e_o_contador`, mas o documento formal de auditoria LGPD pertence à Sprint 8 (#43, aberta) |

## RF11 · Botão de desfazer transação (10 s) (#39)

| # | Critério | Status | Issue / observação |
|---|---|---|---|
| 1 | Após registrar, aparece o botão "Desfazer" por 10 segundos, junto da confirmação (RF20) | ✅ | `ConfirmacaoSucesso.tsx` exibe `Desfazer (10s)` no diálogo acessível (`role="dialog"`, `aria-describedby`) logo após salvar gastos, recebimentos e notas via QR Code em `AnotarGasto.tsx`, ocultando o botão após 10 s sem interação (`ConfirmacaoSucesso.test.tsx`) |
| 2 | Desfazer remove o registro e recalcula o saldo | ✅ | `desfazer()` chama `removerLancamento(ultimoLancamentoId)` → `DELETE /api/v1/transacoes/{id}` + `recarregar()` (`obterSaldoMes`), removendo o registro na API e atualizando o saldo (`AnotarGasto.test.tsx`). Com acompanhante (PR #168), o backend restringe a exclusão ao próprio autor |
| 3 | Atenção à WCAG 2.2.1 (tempo ajustável): o botão não pode sumir enquanto o usuário interage com ele | ✅ | Contagem pausada em `onMouseEnter`, `onFocus` e `onTouchStart` (mostrando `Desfazer (Ns · pausado)`), com botão desabilitado durante a chamada (`disabled={desfazendo}`). Coberto por teste dedicado em `ConfirmacaoSucesso.test.tsx` |

## RF38 · Exportar resumo financeiro (#40)

| # | Critério | Status | Issue / observação |
|---|---|---|---|
| 1 | Disponibilizar opção/botão para exportar o resumo das finanças do usuário | ❌ | **Só existe na API** (`GET /api/v1/resumo/exportar`, PR #166). Não há botão, link ou serviço no frontend para acionar o download (#201) |
| 2 | Permitir a geração e download do arquivo em formatos padronizados (ex.: PDF ou CSV/XLSX) | ⚠️ | No backend, gera e entrega `application/pdf` (ReportLab) e `text/csv; charset=utf-8` (ponto e vírgula, vírgula decimal e BOM para Excel) com `Content-Disposition: attachment` e 17 testes passando em `test_resumo_exportado.py`; falta acionar o download pela interface web (#201) |
| 3 | Garantir que o documento gerado contenha as informações consolidadas de receitas, despesas e saldo do período selecionado | ⚠️ | Reutiliza `resumir_mes`, `gastos_do_periodo`, `listar_do_periodo` e `contas_do_periodo` para o mês solicitado (`AAAA-MM`), exibindo totais, categorias, lançamentos (com rótulo `(automático)`) e contas. Porém `resumo/router.py` usa `Depends(usuario_atual)` em vez de `Depends(acesso_aos_dados)`, fazendo o acompanhante (RF06) exportar os próprios dados em vez dos do titular (#202) |

## Regressão S1–S6

| Verificação | Status | Observação |
|---|---|---|
| Suíte completa de backend (`pytest`) | ✅ | 471/471 no CI `46328061991`, cobertura 95,00% |
| Suíte completa de frontend (`vitest` + build) | ✅ | 163/163 em 27 arquivos (local e CI `46328061991`), `eslint` e `prettier` limpos |
| E2E Playwright (360 px e desktop + acessibilidade) | ✅ | 32/32 no CI `46328061991` (15,3 s) |
| Correções da S5/S6 integradas na `dev` | ✅ | #175 (tela RF06, PR #179), #176 (selo Automático RF18, PR #180), #184 (calendário 48 px, PR #188) e #185 (WCAG 2.5.3 em Contas, PR #200) |
