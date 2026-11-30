# Roteiro do 2º teste com pessoa idosa (Sprint 7)

Pedido na #50: realizar o **2º teste com usuário idoso real**, comparando a experiência com o [roteiro da Sprint 4](../sprint-4/roteiro-teste-usuario.md) e avaliando os fluxos adicionados nas Sprints 5 a 7 (acompanhante familiar, calendário de vencimentos, biometria, botão Desfazer de 10 s e exportação do resumo).

## Antes da sessão

- [ ] App publicado em **HTTPS** (obrigatório para WebAuthn/biometria no celular) com as correções prioritárias da S6/S7 integradas (#181, PR #199 e #201)
- [ ] Evolution API ativa para o fluxo do WhatsApp (áudio RF13, saldo RF23 e dar baixa em conta RF31)
- [ ] Pedir autorização por escrito (LGPD): registrar apenas observações de uso, **sem** nome, telefone ou dados financeiros reais
- [ ] Usar o **celular da própria pessoa** (com a fonte, zoom e leitor biométrico reais do aparelho)
- [ ] Não apontar nem dizer o nome do botão; só intervir se a pessoa travar por mais de 2 minutos (marcar *"com ajuda"*)

## Tarefas (comparando base da S4 + novidades S5–S7)

| # | Bloco | O que pedir (sem nomes de botão) | O que observar |
|---|---|---|---|
| 1 | Base S4 + RF02 | "Entre no Vero e, se o celular perguntar, ative a entrada pela digital." | Entendeu a proposta da digital? Conseguiu ativar ou preferiu ficar no PIN? |
| 2 | Base S4 + RF11 | "Anote um gasto de 42 reais no mercado — e logo depois imagine que digitou errado e desfaça." | Achou o botão Desfazer dentro dos 10 s? Percebeu que a contagem pausou ao tocar/focar? |
| 3 | S6 · RF34 | "Veja no calendário quais contas vencem neste mês e abra as de um dia específico." | Conseguiu tocar nos dias no celular sem errar o alvo? Entendeu os ícones de situação? |
| 4 | S5 · RF06 | "Convide um familiar de confiança para ajudar nas suas contas (e depois tire o acesso)." | Achou onde gerenciar acompanhante? Entendeu o que o familiar pode ou não fazer? |
| 5 | S5/S6 · WhatsApp | "Pergunte ao assistente quanto dinheiro ainda tem no mês (pode mandar por áudio)." | O áudio foi entendido rápido (≤ 5 s)? A resposta em linguagem simples ficou clara? |
| 6 | S7 · RF38 | "Salve um resumo deste mês para guardar ou mandar para seu familiar." *(após #201)* | Achou como exportar? Conseguiu abrir o PDF no celular e entender os totais? |

## Registro durante a sessão

| Tarefa | Concluiu? (sozinha / com ajuda / não) | Tempo | Onde travou | Frase marcante |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |
| 5 | | | | |
| 6 | | | | |

## Comparação S4 vs S7

| Indicador | 1º teste (S4) | 2º teste (S7) | Evolução observada |
|---|---|---|---|
| Tarefas concluídas sozinha | *(pendente de execução)* | | |
| Tarefas concluídas com ajuda | *(pendente de execução)* | | |
| Tarefas não concluídas | *(pendente de execução)* | | |
| Principal dificuldade relatada | *(pendente de execução)* | | |
| Preferência: app ou WhatsApp | *(pendente de execução)* | | |

## Depois da sessão

- Perguntar: *"O que ficou mais fácil?"*, *"O que ainda confundiu?"* e *"Você se sentiria segura usando com um familiar acompanhando?"*
- Abrir uma issue de bug para cada trava encontrada (`sprint-7` ou `sprint-8`) antes da entrega final (#51).
