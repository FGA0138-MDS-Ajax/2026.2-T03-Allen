# Plano de Implantação em Produção e Release `v1.0.0`

Documento referente à issue **#41** (`[S8] CI/CD · Implantação em produção (release v1.0.0)`), reunindo o fluxo real de publicação, checklist de smoke test, plano de rollback, massa de dados fictícia para demonstração e notas da release `v1.0.0`.

## 1. Pipeline de CI/CD existente

O repositório possui automação completa em `.github/workflows/`:

| Workflow | Arquivo | Gatilho | O que executa |
| :--- | :--- | :--- | :--- |
| `CI` | `.github/workflows/ci.yml` | Push / PR em `dev` e `main` | Backend (`ruff`, `pytest` cobertura >= 70%), Frontend (`eslint`, `prettier`, `tsc`, `vitest`, `vite build`), E2E (`Playwright` 360px e desktop) |
| `Segurança` | `.github/workflows/seguranca.yml` | Push / PR em `dev` e `main` | `Bandit`, `Gitleaks` e `Trivy` |
| `CD` | `.github/workflows/cd.yml` | Conclusão verde do `CI` em `main` | Build e publicação das imagens Docker `backend` e `frontend` no GHCR (`ghcr.io/${GITHUB_REPOSITORY,,}-backend:<sha>` e `-frontend:<sha>`, além de `:latest`) |

## 2. Passo a passo para publicar a `v1.0.0`

1. **Promover `dev` para `main`:** revisar e aprovar o PR de `dev` para `main` garantindo que `CI` e `Segurança` estejam 100% verdes.
2. **Aguardar o workflow `CD`:** confirmar no GitHub Actions a publicação das imagens no GHCR para o commit da `main`.
3. **Criar a tag e Release `v1.0.0`:**
   ```bash
   git checkout main
   git pull origin main
   git tag -a v1.0.0 -m "Release v1.0.0 — Vero"
   git push origin v1.0.0
   ```
4. **Configurar variáveis de ambiente de produção (`backend/app/nucleo/config.py`):**
   - Obrigatórias de núcleo/auth: `DATABASE_URL`, `SECRET_KEY`, `CHAVE_CODIGO_RECUPERACAO`, `ENVIO_EMAIL` (e credenciais SMTP/provedor).
   - Assistente / Evolution API: `EVOLUTION_URL`, `AUTHENTICATION_API_KEY`, `INSTANCE_NAME`, `WHATSAPP_API_URL`, `WHATSAPP_TOKEN`, `LEITOR_COMPROVANTE`, `AI_API_KEY`.
   - Frontend: `VITE_API_URL`, `VITE_WHATSAPP_NUMERO`.
5. **Atualizar o servidor de produção e aplicar migrações:**
   - Aplicar migrações do banco: `alembic upgrade head`
   - Subir os contêineres apontando para o SHA exato publicado pelo workflow `CD` no GHCR.
   - Validar o recebimento de webhook na Evolution API apontando para `POST /webhook/whatsapp` (com header `apikey`).

## 3. Checklist de smoke test em produção

Executar imediatamente após o deploy da `v1.0.0`:

- [ ] `GET /` do backend retorna `200 OK` com `{"status": "online", ...}`.
- [ ] Frontend carrega em HTTPS sem erros de console em desktop (1280px) e celular (360px).
- [ ] Página `/privacidade` abre sem login e também pelo link na área logada (`/inicio`).
- [ ] Cadastro de conta fictícia (`/cadastro`), login com PIN (`/entrar`) e fluxo *"Esqueci meu PIN"* funcionam e definem cookie `vero_session` com `SameSite=Lax; Secure`.
- [ ] Registro de gasto e entrada pela web (`/anotar-gasto`) atualiza saldo em `/inicio` e aparece em `/extrato` (incluindo botão `Desfazer` de 10 s).
- [ ] Cadastro de conta a pagar (`/contas`) e marcação como paga refletem no saldo do dia e no filtro de período.
- [ ] Envio de mensagem de texto no WhatsApp (`POST /webhook/whatsapp`) registra o gasto e atualiza o painel web em tempo real via WebSocket.
- [ ] Fluxo de acompanhante (`/acompanhante`) gera convite, aceita, alterna para conta do titular e revoga acesso corretamente.

## 4. Plano de rollback

Caso qualquer item do smoke test falhe em produção:

1. **Reverter os contêineres de produção para a imagem GHCR do SHA anterior estável** (ex.: `ghcr.io/<org>/<repo>-backend:<sha-anterior>` e `-frontend:<sha-anterior>` no orquestrador/compose de produção). *(Nota: o `docker-compose.yml` da raiz é voltado ao ambiente local de desenvolvimento com `build: ./backend`.)*
2. **Reverter migração de banco (somente se a release alterou schema):**
   ```bash
   alembic downgrade -1
   ```
   Em caso de inconsistência de dados, restaurar o snapshot automático do PostgreSQL/Supabase anterior à janela de deploy.
3. **Revalidar `GET /` e login** para confirmar recuperação do serviço.

## 5. Massa de dados fictícia para demonstração

Para a apresentação final, usar **exclusivamente dados fictícios** (sem dados reais de terceiros, em conformidade com a LGPD):

- **Titular fictício:** `Maria da Silva` — celular `(61) 99999-0001` — e-mail `maria.demo@vero.local` — PIN `1234`.
- **Acompanhante fictício:** `João Silva (Filho)` — celular `(61) 99999-0002`.
- **Entradas fictícias:** Aposentadoria `R$ 2.800,00`, Renda extra `R$ 450,00`.
- **Contas a pagar fictícias:** Energia elétrica `R$ 165,00` (vence dia 10), Água `R$ 84,50` (vence dia 15), Internet `R$ 119,90` (vence dia 20).
- **Gastos fictícios:** Farmácia `R$ 63,80`, Supermercado `R$ 245,00`, Padaria `R$ 18,50`.
- **Meta de saldo do mês (tela Início):** `R$ 800,00` para guardar no fim do mês.

## 6. Notas da Release `v1.0.0` (rascunho pronto para GitHub Releases)

> ### Vero `v1.0.0`
> Primeira versão estável do **Vero**, assistente financeiro acessível focado em simplicidade, clareza visual e integração com WhatsApp.
>
> **Principais entregas:**
> - Cadastro e acesso simplificado por PIN de 4 números, biometria (WebAuthn) e recuperação de PIN por e-mail.
> - Assistente no WhatsApp (Evolution API) com leitura de texto, áudio e foto de recibos/boletos, além de alertas de vencimento.
> - Painel web responsivo (360px a desktop) com Início, Contas a pagar (lista e calendário), Extrato com filtro por período e exportação PDF/CSV, Anotar gasto (com QR Code NFC-e e Desfazer 10 s), Investimentos e Acompanhante.
> - Atualização em tempo real via WebSocket e tour guiado por áudio (acessibilidade).
> - Política de Privacidade pública (`/privacidade`) e conformidade com a LGPD.
> - Qualidade verificada: 493 testes de backend (95,13% de cobertura), 208 testes de frontend, 32 testes E2E (Playwright) e workflow `Segurança` (Bandit, Gitleaks, Trivy) verde.
