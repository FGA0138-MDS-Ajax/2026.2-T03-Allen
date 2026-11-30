# Roteiro de Apresentação e Ensaio — Release `v1.0.0`

Roteiro estruturado para os ensaios e apresentação final do **Vero** (issue **#51**), utilizando exclusivamente a massa de dados fictícia definida no [Plano de release v1.0.0](release-v1.0.0.md).

## 1. Preparação antes de começar (5 minutos antes)

- Confirmar backend e frontend respondendo sem erros (ou ambiente de produção ativo).
- Abrir duas janelas lado a lado (ou alternar rapidamente):
  1. **Aplicativo web do Vero** em resolução de celular (360px) ou desktop limpo.
  2. **WhatsApp** conectado ao número do assistente (com o contato de demonstração já limpo).
- Conferir que todos os dados exibidos pertencem à persona fictícia **Maria da Silva** (sem dados pessoais reais de integrantes ou terceiros).
- Deixar a aba do **GitHub Pages** (`docs/`) aberta para mostrar métricas de qualidade e rastreabilidade caso a banca pergunte.

## 2. Sequência da demonstração ao vivo (7 a 10 minutos)

| Etapa | Tempo | O que mostrar | Mensagem-chave |
| :--- | :--- | :--- | :--- |
| 1. Problema e proposta | 1 min | Tela `/boas-vindas` e `/privacidade` | O Vero traduz finanças pessoais para linguagem simples, acessível e protegida pela LGPD. |
| 2. Entrada simples | 1 min | Login com PIN de 4 números (`/entrar`) e botão `"Esqueci meu PIN"` | Sem senhas complexas nem termos técnicos; suporte a biometria (WebAuthn) e recuperação por código no e-mail. |
| 3. Visão geral e acessibilidade | 1,5 min | Tela `/inicio` + botão `"Ouvir explicação"` (tour em áudio) | Quanto sobrou no mês, contas próximas do vencimento, meta de saldo do mês e guia falado para quem prefere ouvir. |
| 4. Registro pelo WhatsApp | 2 min | Enviar *"Gastei 45 reais na farmácia"* no WhatsApp e mostrar atualização em tempo real no `/extrato` | O usuário anota onde já conversa todo dia; o painel atualiza na hora via WebSocket (`p95 < 1 ms` no parser local). |
| 5. Contas a pagar e filtro | 1,5 min | Tela `/contas`: marcar conta como paga + filtrar período e exportar resumo no `/extrato` | Saldo do dia reflete contas pagas e pendentes com clareza visual; resumo mensal exportável em PDF/CSV. |
| 6. Pessoa de confiança | 1 min | Tela `/acompanhante` | O titular convida um familiar de confiança para acompanhar e ajudar, e pode revogar o acesso quando quiser. |
| 7. Qualidade e entrega | 1 min | Números finais da `v1.0.0` | 493 testes backend (95,13% cobertura), 208 frontend, 32 E2E, workflow `Segurança` (Bandit/Gitleaks/Trivy) verde. |

## 3. Plano B (se houver instabilidade de internet ou WhatsApp)

- Se o webhook do WhatsApp oscilar durante a apresentação, demonstrar o registro imediato pela tela `/anotar-gasto` (mesmo fluxo de categorização, QR Code NFC-e e botão `Desfazer` de 10 s) e mostrar o vídeo/prints de backup da conversa no WhatsApp.
- Se o servidor externo ficar lento, alternar para a instância local (`iniciar-backend.bat` + `iniciar-dev.bat`) previamente populada com a mesma massa fictícia da persona Maria da Silva.

## 4. Checklist de ensaio da equipe

- [ ] Cronometrar a fala completa dentro do tempo estipulado pela banca.
- [ ] Validar quem apresenta cada bloco (problema, demo web, demo WhatsApp, arquitetura/qualidade).
- [ ] Testar projeção em tela cheia para confirmar legibilidade das fontes e contraste.
- [ ] Revisar respostas rápidas para perguntas esperadas: segurança do PIN/LGPD, tempo de resposta do assistente (RNF04), acessibilidade (WCAG 2.1 AA), cobertura de testes e status transparente do RF36 no backlog pós-`v1.0.0`.
