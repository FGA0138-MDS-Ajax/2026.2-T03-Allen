# Sprint 6: validação dos critérios de aceite

Ambiente: **local** (ainda não existe staging), com banco novo (`vero_qa`, todas as migrations até a `0016`) e Valkey ·
Data: 29/11 · Responsável: Gabriel (QA) · Commit: `bbea8d1` (`dev`)

Os seis cartões da S6 (#32–#37) estavam fechados como concluídos. A validação seguiu três caminhos:

- **WhatsApp:** o webhook do assistente (`processar_responder`) recebeu as frases como chegariam do WhatsApp, com o banco
  e o Valkey de verdade; só o envio pela Evolution API foi interceptado. A rotina das 9h (`lembretes_whatsapp`) rodou
  com contas reais no banco.
- **App:** Chromium com tela de 360 px (Playwright), contra a API e o banco de verdade, com o axe (WCAG 2.1 AA).
- **Código e testes:** leitura do código de cada cartão e dos testes que entraram com ele.

Legenda: ✅ passou · ❌ falhou (issue aberta) · ⚠️ passou em parte · ⏳ depende de algo fora do alcance da QA local

## RF27 · Conta a pagar a partir de foto (#32)

| # | Critério | Status | Issue / observação |
|---|---|---|---|
| 1 | Foto de boleto ou conta → valor e vencimento → cria a conta a pagar (RF25) | ✅ | Fluxo completo coberto por `test_assistente_rf27.py` (13 testes), inclusive a leitura pela API do Claude com resposta simulada. A leitura real ficou ⏳: não havia `AI_API_KEY` no ambiente |
| 2 | Diferencia "conta a pagar" de "comprovante de gasto" (RF14) | ✅ | Decisão: classificação automática quando a foto ou a legenda deixam claro (vencimento, "boleto", "conta de luz"); quando fica ambíguo, **pergunta** "já foi pago, entrou dinheiro ou é uma conta a pagar?". Respondido "já paguei", vira gasto |
| 3 | Confirmação antes de salvar (RF15) e preenchimento manual (RF16) | ✅ | Pede confirmação com valor e vencimento; aceita correção antes de salvar; sem vencimento, pergunta a data e valida o formato. Falha do banco mantém a pendência |
| 4 | Resposta em até 5 s (RNF04) | ⏳ | Depende da API do Claude. Mesma pendência da foto de comprovante (RF14) na S4: medir com `scripts/medir-rnf04.py` e a chave |

## RF29 · Aviso antecipado do assistente (#33)

| # | Critério | Status | Issue / observação |
|---|---|---|---|
| 1 | Lembrete no WhatsApp 3 dias antes do vencimento | ✅ | Conta da luz vencendo em 3 dias → "sua conta 'Luz' vence em 3 dias, no dia 02/12, no valor de R$ 187,35. Separe o dinheiro…". A antecedência vem de `nuDiasAlerta` (padrão 3) |
| 2 | Reutiliza o job do RF28 | ✅ | Uma rotina só (`lembretes_whatsapp`, 9h de Brasília) decide entre o aviso do dia (RF28) e o antecipado (RF29) |
| 3 | Não avisa conta paga e não duplica | ✅ | Com 4 contas (vence em 3 dias, vence hoje, vence em 10 dias, já paga): 2 avisos. Rodando de novo no mesmo dia: 0. O `tblAviso` aceita um aviso por conta, momento e canal |

## RF31 · Pagar conta respondendo o aviso (#34)

| # | Critério | Status | Issue / observação |
|---|---|---|---|
| 1 | Responder "pago" ao aviso marca **aquela** conta como paga | ⚠️ | Funciona com as respostas exatas ("pago", "Pago!", "Já paguei", "PAGO"). **Frases do dia a dia não funcionam** e as piores abrem um gasto novo: "paguei a luz" → "Quanto foi esse gasto com Moradia?". Se a pessoa responde o valor, a conta entra **duas vezes no saldo** (−R$ 374,70 para uma luz de R$ 187,35) (#181). Botão de resposta rápida: não implementado (era opcional) |
| 2 | Com mais de uma conta, pergunta qual | ✅ | "Encontrei mais de uma conta com aviso. Qual você pagou? 1. Água… 2. Luz…" → "luz" → "Pronto! Marquei *Luz* como paga." Aceita o número ou o nome |
| 3 | App atualizado na hora (RF17) | ✅ | Publica `conta_atualizada`. No app aberto na visão de calendário, o dia passou de "2 a vencer" para "1 a vencer, 1 paga" **sem recarregar** |

## RF34 · Calendário mensal de vencimentos (#35)

| # | Critério | Status | Issue / observação |
|---|---|---|---|
| 1 | Dias de vencimento marcados com os estados e ícones do RF32 | ✅ | Marcadores e legenda com os mesmos ícones da lista (relógio, alerta e check) para a vencer, em atraso e paga |
| 2 | Tocar num dia mostra as contas daquele dia | ✅ | Toque no dia 30 → a lista abaixo mostra Luz e Água |
| 3 | Navegável por leitor de tela, com alternativa em lista | ⚠️ | Cada dia é um botão com nome falado completo ("30 de novembro de 2026: 2 a vencer") e `aria-pressed`; alternativa em lista no mesmo lugar. Mas no celular de 360 px cada dia tem **35 px de largura**, abaixo do toque mínimo de 48 px do projeto (#184). E o axe acusa os botões "Marcar como paga" da lista do dia (#185) |
| 4 | Atualiza com os registros do assistente (RF17) | ✅ | Ver RF31, critério 3 |

## RF35 · Cadastro de investimentos (#36)

| # | Critério | Status | Issue / observação |
|---|---|---|---|
| 1 | Inserir investimentos informando o tipo (Renda Fixa ou CDB) | ⚠️ | **Só existe na API** (`POST /api/v1/investimentos`, PR #160). Não há tela nem entrada no menu (#183) |
| 2 | Exibir a lista de investimentos com os detalhes | ⚠️ | Idem: `GET /api/v1/investimentos` funciona e só mostra os da própria pessoa; falta a tela (#183) |
| 3 | Validar valores e datas | ✅ | Valor positivo, datas coerentes, taxa prefixada até 100% a.a. e CDI até 300%, tipo e indexador só com os valores previstos, mensagens apontando o campo (`test_investimentos.py`) |

## RF36 · Acompanhamento de rendimentos (#37)

| # | Critério | Status | Issue / observação |
|---|---|---|---|
| 1 | Cálculo ou projeção do rendimento acumulado | ❌ | **Não há código do RF36 na `dev`.** Nenhum commit ou PR cita o RF36 ou a #37, e o módulo de investimentos só cadastra e lista. A #37 foi fechada como concluída em 25/11; **reaberta** nesta QA |
| 2 | Histórico de rendimento por período | ❌ | Idem |
| 3 | Saldo total de investimentos com o rendimento | ❌ | Idem |

## Assistente: frases de pagamento (RF31)

Uma conta avisada e em aberto por vez:

| Frase | Resultado |
|---|---|
| Pago! · Já paguei · PAGO | ✅ dá baixa na conta |
| paguei a luz · ja paguei a conta de luz · paguei sim · sim, paguei · ja paguei hoje cedo | ❌ abre um gasto novo e pede o valor (#181) |
| Paguei a conta | ❌ abre um gasto novo, e ainda na categoria **Saúde** ("conta" casa 76,9% com "consulta") (#181, #182) |
| pago 👍 · pode dar baixa · já está pago | ❌ "Desculpe, não consegui entender…" (#181) |

## Acessibilidade no calendário (RNF01)

| Verificação | Status | Issue / observação |
|---|---|---|
| axe WCAG 2.1 AA na tela de Contas, visão de calendário, com dados reais | ⚠️ | 1 regra grave: `label-content-name-mismatch` nos botões "Marcar como paga" (nome acessível "Marcar a conta Luz como paga") (#185). O calendário em si não teve violação |
| Alvo de toque de 48 px (`--toque-minimo`) | ❌ | Dias com 35 × 58 px em 360 px (#184) |
| Nome falado de cada dia | ✅ | Data por extenso e situação das contas |
| Alternativa em lista | ✅ | Botões "Lista" e "Calendário" com `aria-pressed` |
