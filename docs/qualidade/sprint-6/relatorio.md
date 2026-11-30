# Relatório de QA da Sprint 6

Período planejado: 11/11–15/11 · Validação em 29/11 · Responsável: Gabriel (QA) · Commit: `bbea8d1` (`dev`)

## Resumo

Os seis cartões da S6 (#32–#37) estavam fechados como concluídos, mas a sprint **não passa** no aceite como está. O
achado mais grave é de processo de novo: **o RF36 (#37, rendimentos) foi fechado sem nenhum código na `dev`.** A #37
foi reaberta.

Os outros defeitos que pesam para a pessoa idosa:

- **Responder "paguei a luz" ao aviso não dá baixa e abre um gasto novo** (RF31). Se a pessoa informa o valor, a conta
  entra duas vezes no saldo: −R$ 374,70 para uma luz de R$ 187,35 (#181). Só as respostas exatas ("pago", "já paguei")
  funcionam.
- **Investimentos (RF35) só existem na API:** não há tela para cadastrar nem para ver (#183).
- **Dias do calendário (RF34) com 35 px de largura no celular**, abaixo do toque mínimo de 48 px do projeto (#184).

O que está bom: o aviso antecipado (RF29), que reaproveita a rotina do RF28, não avisa conta paga e não duplica; a
escolha da conta quando há mais de uma (RF31); a atualização do app na hora, sem recarregar (RF17); o fluxo da conta a
pagar por foto (RF27), com confirmação, pergunta quando a foto é ambígua e preenchimento manual; o calendário com nome
falado em cada dia e alternativa em lista; e a regressão da S1–S5, sem nenhuma falha.

Foram **5 bugs registrados** (#181–#185) e **1 cartão reaberto** (#37).

## Números

| Verificação | Resultado |
|---|---|
| Critérios de aceite (20) | 12 ✅ · 4 ⚠️ · 3 ❌ · 1 ⏳ ([detalhes](validacao-criterios.md)) |
| RNF04, conta a pagar por foto em até 5 s | ⏳ sem `AI_API_KEY` no ambiente da QA |
| Backend (pytest, Postgres 16 e Valkey) | **471/471**, cobertura 94,97%, `ruff` limpo. Inclui os testes que sobem as migrations num banco vazio (#171) |
| Frontend (vitest, lint, Prettier, `tsc`, build) | **154/154** e ok |
| Regressão S1–S5, E2E (Playwright, 360 px e desktop) | **32/32** |
| Rotina das 9h com contas reais (RF28 e RF29) | 2 avisos na 1ª rodada, 0 na 2ª (sem duplicar) |
| Frases de pagamento no WhatsApp (RF31) | 3 de 12 dão baixa (#181) |
| axe (WCAG 2.1 AA), Contas na visão de calendário, dados reais | 1 regra grave nos botões "Marcar como paga" (#185) |

## Situação dos cartões

| Cartão | Issue | Situação na QA |
|---|---|---|
| RF27 · Conta a pagar por foto | #32 fechada | ✅ Fluxo completo nos testes. Leitura real e RNF04 ⏳ (falta a chave) |
| RF29 · Aviso antecipado | #33 fechada | ✅ |
| RF31 · Pagar respondendo o aviso | #34 fechada | ⚠️ Só com as palavras exatas; frases comuns viram gasto duplicado (#181) |
| RF34 · Calendário de vencimentos | #35 fechada | ⚠️ Funciona e atualiza sozinho; alvo de toque pequeno no celular (#184) |
| RF35 · Cadastro de investimentos | #36 fechada | ⚠️ Só API, sem tela (#183) |
| RF36 · Rendimentos | #37 **reaberta** | ❌ Sem código na `dev` |

## Bugs registrados

| Issue | Gravidade | Stack | Resumo |
|---|---|---|---|
| #181 | Alta | back-end | RF31: "paguei a luz" não dá baixa e abre um gasto novo; a conta entra duas vezes no saldo |
| #183 | Média | front-end | RF35: sem tela para cadastrar e listar investimentos |
| #184 | Média | front-end | RF34: dias do calendário com 35 px de largura, abaixo do toque mínimo de 48 px |
| #182 | Baixa | back-end | "Paguei a conta" vira gasto de Saúde: "conta" casa 76,9% com "consulta" |
| #185 | Baixa | front-end | "Marcar como paga": nome acessível diferente do texto visível (WCAG 2.5.3) |
| #37 | — | back + front | RF36 reaberto: fechado como concluído sem código |

## Processo

- **Cartão fechado antes do código entrar na `dev`:** a #32 foi fechada em 28/11 e o PR #170 entrou em 29/11; a #34
  foi fechada em 25/11 e o PR #163 entrou em 29/11. Os dois chegaram à `dev`, mas, se algum PR tivesse sido recusado, o
  cartão ficaria fechado sem a funcionalidade, como aconteceu de fato com a #37. **Antes de fechar um cartão, conferir que
  o PR entrou na `dev`.**
- **`Closes #N` não fecha a issue quando o merge é na `dev`** (só na `main`). Por isso há cartões fechados à mão antes
  da hora e issues que ficam abertas depois do merge (como a #164). Vale combinar: quem mergeia fecha a issue.
- **Cartão com API e sem tela:** é a terceira sprint seguida (RF37 na S4, RF06 na S5 em #175 — tela entregue no #179
  durante esta QA —, RF35 agora). Para os cartões com critério do tipo "exibir" ou "permitir ao usuário", a definição de
  pronto deveria incluir a tela.

## Preparação para a inspeção

A inspeção do repositório era em 16/11 e já passou; o estado abaixo é o de 29/11.

| Item | Situação | Observação |
|---|---|---|
| README | ✅ | Problema, solução, funcionalidades, tecnologias, planejamento das sprints, processo e badges de CI e Segurança. As instruções para rodar ficam em `docs/desenvolvimento/rodar-local.md` |
| Badge de CI | ⚠️ | Os badges apontam para a `main`, que está **121 commits atrás** da `dev` (último merge em 23/11). O PR #178 promove a `dev` para a `main` |
| Docs versionados | ✅ | `docs/` com MkDocs publicado no GitHub Pages; QA da S1–S5 na `dev` (a S5 entrou pelo #174 durante esta QA) e S6 neste PR |
| PRs com revisão | ✅ | Os **59 PRs** mergeados na `dev` desde 11/11 tiveram ao menos uma aprovação. A regra da `dev` exige 1 aprovação e descarta a aprovação antiga quando chega commit novo |
| CI obrigatório para mergear | ⚠️ | A regra (ruleset) da `dev` não exige o "CI ok"; a proteção clássica da branch só pode ser lida por administrador e não foi conferida. Se nenhuma das duas exigir, um PR com CI vermelho pode ser mergeado |
| Issues abertas triadas | ⚠️ | #41, #42, #43 e #177 sem responsável; #175, #176 e #177 sem marco |

Os pontos de controle de 09/11 e 11/11 também já passaram. Este relatório e a validação servem de material para o
próximo.

## O que ficou para depois

- Corrigir os 5 bugs e implementar o RF36 (#37) e a tela do RF35 (#183).
- **RNF04 real** da conta a pagar por foto, junto com o da foto de comprovante (pendente desde a S4).
- Decidir se o "pago" do RF31 ganha um botão de resposta rápida (era opcional no critério).
- Marcar o "CI ok" como obrigatório na regra da `dev`.

## Riscos

- **Saldo errado sem aviso:** o #181 não dá erro nenhum; a pessoa só vê o saldo menor do que deveria. Com o público
  idoso, isso mina a confiança no app. É o primeiro a corrigir.
- **Foto de conta enviada a terceiro (LGPD):** como a foto de comprovante (RF14), a conta a pagar por foto manda a
  imagem à API da Anthropic. Precisa estar na política de privacidade e na auditoria do RNF05 (#43).
- **Mensagens proativas pela Evolution API:** os avisos antecipados aumentam o volume de mensagens enviadas sem a pessoa
  ter escrito antes. O risco de bloqueio do número continua o mesmo apontado na S4.
