# Matriz de Rastreabilidade Final (RF01–RF38 e RNF01–RNF05)

Consolidação de ponta a ponta dos requisitos do **Vero** para a release `v1.0.0` (issue **#51**), alinhada aos códigos oficiais do Documento de Visão (`Turma03_Grupo_Allen.pdf`) e às validações das Sprints 1 a 7.

## 1. Requisitos Funcionais (RF)

| ID | Requisito | Sprint | Status na `v1.0.0` | Verificação principal |
| :--- | :--- | :--- | :--- | :--- |
| RF01 | Acesso por PIN numérico curto (4 dígitos) + recuperação por e-mail | S1 / S8 | Atendido | `Entrar.tsx` (PIN + fluxo "Esqueci meu PIN"), `identidade/router.py`, `Entrar.test.tsx` |
| RF02 | Acesso por biometria (WebAuthn) | S7 | Atendido | `biometria.ts`, `identidade/router.py`, `Entrar.test.tsx`, `biometria.test.ts` |
| RF03 | Cadastro por número de celular (nome, celular, e-mail, PIN) | S1 / S7 | Atendido | `Cadastro.tsx`, `Cadastro.test.tsx`, testes backend identidade |
| RF04 | Direcionamento para o assistente no WhatsApp após cadastro | S2 | Atendido | `Cadastro.tsx` (passo 4), `Cadastro.test.tsx` |
| RF05 | Navegação guiada por áudio no primeiro acesso | S3 / S7 | Atendido | `TourAudioProvider`, `TourAudio.test.tsx`, `docs/testes/pr-83-rf05-tour-audio.md` |
| RF06 | Perfil de acompanhante familiar (convite, alternância e revogação) | S5 / S7 | Atendido | `Acompanhante.tsx`, `acompanhante.ts`, `identidade/router.py` (PR `#179`) |
| RF07 | Escaneamento de QR Code da nota fiscal (NFC-e) | S3 | Atendido | `LeitorQrCode.tsx`, `nfce.test.ts`, `docs/testes/pr-84-rf07-qrcode-nfce.md` |
| RF08 | Digitação de valores em teclado numérico | S1 | Atendido | `TecladoNumerico.tsx`, `TecladoNumerico.test.tsx` |
| RF09 | Seleção de categoria por ícones | S1 | Atendido | `SeletorCategoria.tsx`, `SeletorCategoria.test.tsx` |
| RF10 | Edição e exclusão no histórico de transações | S2 / S4 | Atendido | `Extrato.tsx`, `Extrato.test.tsx`, `transacoes/router.py` |
| RF11 | Botão de desfazer transação (10 s) | S7 | Atendido | `ConfirmacaoSucesso.tsx`, `ConfirmacaoSucesso.test.tsx` |
| RF12 | Assistente: processamento de gastos por texto | S2 / S8 | Atendido | `extrator.py`, 30/30 no benchmark S8 (`p95 = 0,094 ms`) |
| RF13 | Assistente: processamento de áudio | S5 | Atendido | `assistente/audio.py`, `test_assistente_rf13_audio.py`, `medir_rnf04_audio.py` |
| RF14 | Assistente: leitura de fotos de comprovantes | S4 | Atendido | Leitor de imagem backend + `scripts/medir-rnf04.py` |
| RF15 | Assistente confirma antes de salvar | S2 / S4 | Atendido | `assistente/router.py` + testes conversacionais backend |
| RF16 | Preenchimento manual quando o assistente falha | S4 | Atendido | Fluxo de correção no assistente + `AnotarGasto.tsx` |
| RF17 | Registro do assistente reflete instantaneamente no app (WebSocket) | S2 / S7 | Atendido | `tempo_real/` backend + `useTempoReal` no frontend (PR `#199`) |
| RF18 | Lançamento recorrente automático de gastos fixos | S5 / S7 | Atendido | `lancar_gastos_fixos` (Celery Beat) + selo Automático (PR `#180`) |
| RF19 | Saldo disponível na tela inicial | S1 / S7 | Atendido | `Inicio.tsx`, `Inicio.test.tsx`, `resumo/router.py` |
| RF20 | Respostas visuais de confirmação | S3 | Atendido | `ConfirmacaoSucesso.tsx`, `AlertaStatus.tsx` |
| RF21 | Botão de áudio para leitura de valores | S3 | Atendido | `BotaoAudio.tsx`, `BotaoAudio.test.tsx` |
| RF22 | Elemento gráfico de saldo | S2 / S4 | Atendido | `GraficoSaldo.tsx`, `Inicio.tsx` |
| RF23 | Assistente mostra a situação financeira (saldo) | S5 | Atendido | `eh_pergunta_saldo` + `servico_transacoes.resumir_mes` |
| RF24 | Resumo proativo do assistente (semanal/mensal) | S4 | Atendido | Rotina agendada + adaptador Evolution API (PR `#154`) |
| RF25 | Cadastro de contas a pagar | S2 / S7 | Atendido | `Contas.tsx`, `Contas.test.tsx`, `contas/router.py` |
| RF26 | Contas fixas mensais (recorrentes) | S4 | Atendido | `Contas.tsx`, `contas/router.py` |
| RF27 | Conta a pagar a partir de foto de boleto | S6 | Atendido | `test_assistente_rf27.py` (13 testes) |
| RF28 | Aviso de contas a vencer, no app e no WhatsApp | S4 | Atendido | Alertas em `Inicio`/`Contas` + job `lembretes_whatsapp` |
| RF29 | Aviso antecipado do assistente | S6 | Atendido | Job `lembretes_whatsapp` (9h Brasília) |
| RF30 | Marcar conta como paga | S2 / S7 | Atendido | `PATCH /api/v1/contas/{id}/pagamento`, `Contas.test.tsx` |
| RF31 | Pagar conta respondendo o aviso no WhatsApp | S6 / S8 | Em revisão | Correção de borda (`#181`, `#182`) submetida no PR `#214` |
| RF32 | Lista diária de contas com cores e ícones | S2 / S7 | Atendido | `Contas.tsx`, `saldoPorDia` (PR `#199`) |
| RF33 | Filtro de contas pagas e pendentes (e período) | S4 / S7 | Atendido | `Contas.tsx`, `SeletorPeriodo.tsx` (modos `todos`, `mes`, `datas`) |
| RF34 | Calendário mensal de vencimentos | S6 / S7 | Atendido | `CalendarioVencimentos.tsx` (PR `#188`) |
| RF35 | Cadastro e edição de investimentos (CDB / renda fixa) | S6 / S7 | Atendido | `Investimentos.tsx`, `investimentos/router.py` (PR `#208`) |
| RF36 | Acompanhamento de rendimentos de investimentos | S6 | Pendente (backlog pós-`v1.0.0`) | Sem cálculo/projeção de rendimento implementado no backend/frontend (registrado na QA da S6) |
| RF37 | Registro de compras parceladas | S4 / S7 | Atendido | `Contas.tsx`, `Contas.test.tsx` (`#134`) |
| RF38 | Exportar resumo financeiro mensal (PDF / CSV) | S7 | Atendido | `ExportarResumo.tsx` em `Extrato.tsx`, `resumo/router.py` |

## 2. Requisitos Não Funcionais (RNF)

| ID | Requisito | Meta | Status na `v1.0.0` | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| RNF01 | Acessibilidade (WCAG 2.1 AA, alvos >= 48 px, contraste >= 4,5:1) | Conformidade AA | Atendido | Tokens de contraste, `var(--toque-minimo)`, tour em áudio, `Escape` em modais, `role="alert"` |
| RNF02 | Linguagem simples sem jargão contábil | 100% PT-BR simples | Atendido | `docs/linguagem.md`, telas revisadas, `/privacidade` e erros de `api.ts` em linguagem simples |
| RNF03 | Responsividade (celular 360px a desktop) | Sem overflow horizontal | Atendido | 32 testes Playwright (360px + desktop) + correções 360px em modais, `TourAudio` e `CalendarioVencimentos` |
| RNF04 | Performance do assistente | Resposta <= 5 s (p95) | Atendido (texto local) / Script pronto (foto e áudio) | [Relatório RNF04](relatorio-rnf04.md): `p95 = 0,094 ms` no extrator local |
| RNF05 | Segurança e conformidade LGPD | Zero vazamentos + política pública | Atendido | [Auditoria RNF05](auditoria-seguranca-lgpd.md), `/privacidade`, workflow `Segurança` verde |
