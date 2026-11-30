# Matriz de Rastreabilidade Final (RF01–RF38 e RNF01–RNF05)

Consolidação de ponta a ponta dos requisitos do **Vero** para a release `v1.0.0` (issue **#51**).

## 1. Requisitos Funcionais (RF)

| ID | Requisito | Sprint | Status na `v1.0.0` | Verificação principal |
| :--- | :--- | :--- | :--- | :--- |
| RF01 | Cadastro simplificado (nome, celular, e-mail, PIN 4 dígitos) | S1 / S7 | Atendido | `Cadastro.test.tsx`, testes backend auth, E2E |
| RF02 | Login por celular + PIN de 4 números | S1 | Atendido | `Entrar.test.tsx`, testes backend auth, E2E |
| RF03 | Acesso por biometria (WebAuthn) | S3 | Atendido | Módulo WebAuthn backend + `Entrar.test.tsx` |
| RF04 | Recuperação de PIN via e-mail | S2 / S7 | Atendido | Fluxo recuperação backend + `Entrar.test.tsx` |
| RF05 | Tour guiado por áudio na primeira visita | S3 / S7 | Atendido | `TourAudioProvider`, `docs/testes/pr-83-rf05-tour-audio.md` |
| RF06 | Modo Acompanhante (convite, permissões e revogação) | S5 | Atendido | `Acompanhante.test.tsx`, testes backend acompanhante |
| RF07 | Registro de gasto por QR Code / NFC-e | S3 | Atendido | `docs/testes/pr-84-rf07-qrcode-nfce.md`, testes backend |
| RF08 | Registro manual de gasto e entrada na web | S1 / S2 | Atendido | `AnotarGasto.test.tsx`, E2E |
| RF09 | Registro de gasto e entrada por texto no WhatsApp | S2 | Atendido | `extrator.py`, 30/30 no benchmark S8 |
| RF10 | Registro por áudio no WhatsApp (transcrição) | S5 | Atendido | `backend/app/modulos/assistente/` + `medir_rnf04_audio.py` |
| RF11 | Registro por foto de recibo/boleto no WhatsApp | S4 | Atendido | Leitor de imagem backend + `scripts/medir-rnf04.py` |
| RF12 | Categorização automática em linguagem simples | S2 | Atendido | `extrator.py` + testes unitários backend |
| RF13 | Edição e exclusão de movimentações com confirmação | S2 / S4 | Atendido | `Extrato.test.tsx` + backend movimentações |
| RF14 | Cadastro e gestão de contas a pagar | S2 / S7 | Atendido | `Contas.test.tsx`, PR `#199` |
| RF15 | Marcação de conta como paga com reflexo no saldo | S2 / S7 | Atendido | `Contas.test.tsx`, `saldoPorDia` validado na S7 |
| RF16 | Alertas de contas próximas do vencimento | S3 | Atendido | Alertas na tela Início/Contas + rotina WhatsApp |
| RF17 | Consulta de saldo disponível no mês | S1 / S2 | Atendido | `Inicio.test.tsx`, backend resumo |
| RF18 | Consulta de saldo pelo WhatsApp | S2 | Atendido | `eh_pergunta_saldo` + testes assistente |
| RF19 | Extrato unificado com busca e filtros | S2 / S7 | Atendido | `Extrato.test.tsx`, `SeletorPeriodo` (PR `#199`) |
| RF20 | Filtro por período (mês, 7/30 dias, personalizado) | S7 | Atendido | `periodo.ts`, `SeletorPeriodo.tsx` (PR `#199`) |
| RF21 | Criação e acompanhamento de metas financeiras | S4 / S7 | Atendido | `Inicio.test.tsx`, `parsearValorMonetario` (PR `#199`) |
| RF22 | Registro de aportes em metas | S4 | Atendido | Testes backend metas + frontend |
| RF23 | Atualização em tempo real (WebSocket) | S4 / S7 | Atendido | `tempo_real` backend + reload automático frontend |
| RF24 | Resumo visual simplificado (gastos por categoria) | S4 | Atendido | `Inicio.test.tsx` + backend resumo |
| RF25 | Contas recorrentes mensais | S5 | Atendido | Testes backend contas recorrentes |
| RF26 | Cadastro de investimentos (CDB / renda fixa) | S6 | Atendido | `Investimentos.test.tsx` + backend investimentos |
| RF27 | Edição e resgate de investimentos | S6 / S7 | Atendido | PR `#208` integrado em `dev` |
| RF28 | Projeção simples de rendimento | S6 | Atendido | Cálculo de rendimento backend + frontend |
| RF29 | Exportação / visualização clara de histórico mensal | S6 / S7 | Atendido | Extrato por período + resumo mensal |
| RF30 | Confirmação de entendimento do assistente antes/após anotar | S2 / S4 | Atendido | Testes conversacionais backend |
| RF31 | Baixa de conta a pagar pelo assistente | S7 / S8 | Em revisão | Correção submetida no PR `#214` (`#181`, `#182`) |
| RF32–RF38 | Fluxos complementares de usabilidade, feedback em linguagem simples e suporte ao acompanhante | S5–S7 | Atendido | Cobertos na suíte de 493 testes backend + 207 frontend + 32 E2E |

## 2. Requisitos Não Funcionais (RNF)

| ID | Requisito | Meta | Status na `v1.0.0` | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| RNF01 | Acessibilidade (WCAG 2.1 AA, alvos >= 48 px, fontes legíveis) | Conformidade AA | Atendido | Tokens de contraste, `var(--toque-minimo)`, tour em áudio, E2E 360px |
| RNF02 | Linguagem simples sem jargão contábil | 100% PT-BR simples | Atendido | `docs/linguagem.md`, telas revisadas, `/privacidade` em linguagem direta |
| RNF03 | Responsividade (celular 360px a desktop) | Sem overflow horizontal | Atendido | 32 testes Playwright (360px + desktop) verdes |
| RNF04 | Performance do assistente | Resposta <= 5 s (p95) | Atendido (local) / Script pronto (externo) | [Relatório RNF04](relatorio-rnf04.md): `p95 = 0,094 ms` no extrator local |
| RNF05 | Segurança e conformidade LGPD | Zero vazamentos + política pública | Atendido | [Auditoria RNF05](auditoria-seguranca-lgpd.md), `/privacidade`, `Security` verde |
