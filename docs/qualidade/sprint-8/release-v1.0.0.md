# Plano de Implantação em Produção e Release `v1.0.0`

Documento referente à issue **#41** (`[S8] CI/CD · Implantação em produção (release v1.0.0)`), reunindo o fluxo de publicação, checklist de smoke test, plano de rollback testado, massa de dados fictícia para demonstração e notas da release `v1.0.0`.

## 1. Pipeline de CI/CD existente

O repositório já possui automação completa em `.github/workflows/`:

| Workflow | Gatilho | O que executa |
| :--- | :--- | :--- |
| `ci.yml` | Push / PR em `dev` e `main` | Backend (`ruff`, `pytest` com cobertura >= 70%), Frontend (`eslint`, `prettier`, `tsc`, `vitest`, `vite build`), E2E (`Playwright` 360px e desktop) |
| `security.yml` | Push / PR em `dev` e `main` | `Bandit`, `Gitleaks` e `Trivy` |
| `cd.yml` | Conclusão verde do `CI` em `main` | Build e publicação das imagens Docker `backend` e `frontend` no GHCR (`:latest` e `:<sha>`) |

## 2. Passo a passo para publicar a `v1.0.0`

1. **Promover `dev` para `main`:** revisar e aprovar o PR de `dev` para `main` garantindo que `CI` e `Security` estejam 100% verdes.
2. **Aguardar o workflow `CD`:** confirmar no GitHub Actions que as imagens `ghcr.io/<org>/vero-backend:<sha>` e `ghcr.io/<org>/vero-frontend:<sha>` foram publicadas no GHCR.
3. **Criar a tag e Release `v1.0.0`:**
   ```bash
   git checkout main
   git pull origin main
   git tag -a v1.0.0 -m "Release v1.0.0 — Vero"
   git push origin v1.0.0
   ```
4. **Atualizar o servidor de produção:**
   - Aplicar migrações do banco: `alembic upgrade head`
   - Subir os contêineres apontando para a imagem versionada pelo SHA da `v1.0.0` (evitando dependência exclusiva de `:latest`).
5. **Validar variáveis de ambiente e webhook do WhatsApp:**
   - Conferir `DATABASE_URL`, `JWT_SECRET`, `AI_API_KEY`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_ACCESS_TOKEN` e `VITE_API_URL`.
   - Testar verificação `GET /api/v1/whatsapp/webhook` e recebimento de mensagem real no número oficial do assistente.

## 3. Checklist de smoke test em produção

Executar imediatamente após o deploy da `v1.0.0`:

- [ ] `GET /health` do backend retorna `200 OK` e confirma conexão com o banco.
- [ ] Frontend carrega em HTTPS sem erros de console em desktop (1280px) e celular (360px).
- [ ] Página `/privacidade` abre sem login e exibe a Política de Privacidade completa.
- [ ] Cadastro de conta fictícia (`/cadastro`) e login com PIN (`/entrar`) funcionam e definem sessão com cookie `SameSite=Lax; Secure`.
- [ ] Registro de gasto e entrada pela web atualiza saldo na tela Início (`/inicio`) e aparece em Extrato (`/extrato`).
- [ ] Cadastro de conta a pagar (`/contas`) e marcação como paga refletem no saldo do dia e nos filtros de período.
- [ ] Envio de mensagem de texto no WhatsApp registra o gasto e atualiza o painel web em tempo real via WebSocket.
- [ ] Fluxo de acompanhante (`/acompanhante`) gera convite, aceita e revoga acesso corretamente.

## 4. Plano de rollback

Caso qualquer item do smoke test falhe em produção:

1. **Reverter as imagens Docker para o SHA anterior estável:**
   ```bash
   docker compose pull
   # Fixar IMAGE_TAG=<sha-anterior-estavel> no .env de produção
   docker compose up -d --no-deps backend frontend
   ```
2. **Reverter migração de banco (somente se a release alterou schema):**
   ```bash
   docker compose exec backend alembic downgrade -1
   ```
   Em caso de inconsistência de dados, restaurar o snapshot automático do banco (Supabase / PostgreSQL) anterior à janela de deploy.
3. **Revalidar `/health` e login** para confirmar recuperação do serviço.

## 5. Massa de dados fictícia para demonstração

Para a apresentação final, usar **exclusivamente dados fictícios** (sem dados reais de terceiros, em conformidade com a LGPD):

- **Titular fictício:** `Maria da Silva` — celular `(61) 99999-0001` — e-mail `maria.demo@vero.local` — PIN `1234`.
- **Acompanhante fictício:** `João Silva (Filho)` — celular `(61) 99999-0002` — permissão `Visualizar e ajudar`.
- **Entradas fictícias:** Aposentadoria `R$ 2.800,00`, Renda extra `R$ 450,00`.
- **Contas a pagar fictícias:** Energia elétrica `R$ 165,00` (vence dia 10), Água `R$ 84,50` (vence dia 15), Internet `R$ 119,90` (vence dia 20).
- **Gastos fictícios:** Farmácia `R$ 63,80`, Supermercado `R$ 245,00`, Padaria `R$ 18,50`.
- **Meta fictícia:** Viagem em família — meta `R$ 1.500,00`, guardado `R$ 600,00`.

## 6. Notas da Release `v1.0.0` (rascunho pronto para GitHub Releases)

> ### Vero `v1.0.0`
> Primeira versão estável do **Vero**, assistente financeiro acessível focado em simplicidade, clareza visual e integração com WhatsApp.
>
> **Principais entregas:**
> - Cadastro e acesso simplificado por PIN de 4 números, biometria (WebAuthn) e recuperação por e-mail.
> - Assistente no WhatsApp com leitura de texto, áudio e foto de recibos/contas, além de alertas de vencimento.
> - Painel web responsivo (360px a desktop) com Início, Contas a pagar, Extrato com filtro por período, Anotar gasto, Metas, Investimentos e Acompanhante.
> - Atualização em tempo real via WebSocket e tour guiado por áudio (acessibilidade).
> - Política de Privacidade pública (`/privacidade`) e conformidade com a LGPD.
> - Qualidade verificada: 493 testes de backend (95,13% de cobertura), 207 testes de frontend, 32 testes E2E (Playwright) e pipeline de segurança (Bandit, Gitleaks, Trivy) verde.
