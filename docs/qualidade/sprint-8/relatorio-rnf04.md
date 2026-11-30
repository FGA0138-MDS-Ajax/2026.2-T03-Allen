# Relatório de Performance do Assistente (RNF04)

Relatório referente à issue **#42** (`[S8] RNF04 · Teste de performance: resposta do assistente <= 5 s`) para validar o tempo de resposta do assistente conversacional (texto, áudio e foto).

## 1. Critério de aceite (RNF04)

- **Meta:** o assistente deve responder em **até 5,0 segundos (p95 <= 5 s)** no reconhecimento de texto, áudio curto e foto de comprovante/boleto.
- **Tolerância de erros:** zero timeouts ou erros 5xx durante a bateria de medição.

## 2. Medições executadas

### 2.1 Extrator de texto (30 frases reais em PT-BR — Sprint 8)
Executado localmente sobre `backend/app/modulos/assistente/extrator.py` (`processar_texto_mensagem`) com 30 frases variadas (gastos, receitas, contas a pagar com vencimento, valores por extenso e erros de digitação comuns como *"farmasia"*):

| Métrica | Resultado (S8) | Meta RNF04 | Status |
| :--- | :--- | :--- | :--- |
| Amostras processadas | 30 / 30 (100% extraídas) | 30 | Aprovado |
| Tempo mínimo | 0,041 ms | — | — |
| Média | 0,062 ms | <= 5.000 ms | Aprovado |
| Mediana (p50) | 0,054 ms | <= 5.000 ms | Aprovado |
| Percentil 95 (p95) | 0,094 ms | <= 5.000 ms | Aprovado |
| Pior caso (máximo) | 0,150 ms | <= 5.000 ms | Aprovado |

### 2.2 Histórico de medições do pipeline de texto (Sprint 4)
Na Sprint 4, a medição ponta a ponta do webhook de texto em ambiente local (FastAPI + banco + extrator + resposta) registrou:

- **Média:** 12 ms
- **Pior caso:** 21 ms

Isso confirma que o processamento interno do backend representa menos de 0,5% do orçamento de 5 segundos, deixando praticamente toda a janela disponível para latência de rede e transcrição/leitura externa.

### 2.3 Bateria externa de áudio (Whisper) e foto (Claude Vision)
O repositório dispõe de dois scripts dedicados para medir a latência real com os serviços externos:

| Canal | Script no repositório | Dependência externa | Status na S8 |
| :--- | :--- | :--- | :--- |
| Foto de recibo/boleto | `scripts/medir-rnf04.py` | `AI_API_KEY` (Anthropic), `LEITOR_COMPROVANTE=claude` e pasta local de imagens | Script pronto; pendente execução com credencial real |
| Áudio WhatsApp | `backend/scripts/medir_rnf04_audio.py` | Modelo `faster-whisper` (`int8`) + 3 fixtures em `backend/tests/fixtures/audios/` | Script e fixtures prontos; pendente execução em ambiente com modelo baixado |

> **Transparência:** o ambiente local de QA da Sprint 8 não possui `AI_API_KEY` de produção nem pesos do Whisper pré-baixados. Os tempos reais de foto e áudio devem ser registrados com os comandos exatos abaixo assim que as credenciais estiverem configuradas no servidor.

## 3. Procedimento reproduzível (comandos reais)

### Medição de fotos (30 amostras locais via `router.processar_foto`)
```bash
PYTHONPATH=backend LEITOR_COMPROVANTE=claude AI_API_KEY=sua-chave \
  python scripts/medir-rnf04.py caminho/para/pasta-fotos -n 30
```

### Medição de áudios (Whisper `int8`)
```bash
cd backend
python scripts/medir_rnf04_audio.py
```

## 4. Mitigações de latência já implementadas no Vero
- **Texto:** extração 100% determinística local (regex + `rapidfuzz` + valores por extenso), sem chamada externa de LLM para frases diretas (`p95 < 1 ms`).
- **Áudio:** uso de `faster-whisper` quantizado (`int8`) para manter transcrições curtas abaixo de 2–3 segundos em CPU.
- **Foto:** envio direto da imagem ao leitor de comprovantes apenas quando há mídia, descartando o arquivo após o parse.
- **Orçamento de margem:** como o core do backend consome ~12 ms, há ~4,98 s de margem para rede + Evolution API + Whisper/Vision.
