# Auditoria Final de Segurança e LGPD (RNF05)

Auditoria referente à issue **#43** (`[S8] RNF05 · Auditoria final de segurança e LGPD`) executada sobre a base `dev` (`79b3fd9`) antes da release `v1.0.0`.

## 1. Resumo da verificação

| Item de auditoria | Status | Evidência principal |
| :--- | :--- | :--- |
| Fluxos de autenticação (PIN, JWT, WebAuthn, logout) | Aprovado | Hash de PIN com bcrypt (`backend/app/modulos/autenticacao/`), JWT assinado, WebAuthn com apenas chave pública, limpeza de sessão no logout |
| Autorização e isolamento de dados por usuário | Aprovado com ressalva | Rotas principais filtram por `usuario_id` via dependência de sessão; ressalva registrada para escopo de acompanhante em `investimentos` e `tempo_real` |
| Análise estática e segredos (Bandit, Gitleaks, Trivy) | Aprovado | Workflow `Security` verde no commit `79b3fd9` (run `46417417121`) |
| Dependências e CodeQL / Dependabot | Ressalva operacional | Dependabot desabilitado no repositório fork (`HTTP 403`); revisão manual de dependências via Trivy no CI sem falhas bloqueantes |
| Proteção de sessão e cookies no frontend | Aprovado | `vero_session` endurecido com `SameSite=Lax` e flag `Secure` em HTTPS (`frontend/src/servicos/api.ts`) |
| LGPD: Política de Privacidade e consentimento | Aprovado | Página pública `/privacidade` em linguagem simples, linkada no Cadastro (`/cadastro`) e na tela inicial (`/boas-vindas`) |
| Tratamento de áudios e fotos no WhatsApp | Aprovado | Áudios transcritos e descartados; fotos analisadas para extrair valor/data sem armazenamento persistente no servidor |

## 2. Detalhamento por critério

### 2.1 Autenticação (RF01, RF02, RF03, RF04)
- **PIN numérico de 4 dígitos:** nunca armazenado em texto plano; validação via hash criptográfico no backend.
- **Biometria (WebAuthn):** o dispositivo mantém os dados biométricos localmente; o backend armazena apenas o identificador de credencial e a chave pública.
- **Recuperação de PIN:** utiliza o e-mail cadastrado na criação da conta, sem expor se o telefone existe em mensagens de erro genéricas.
- **Sessão no frontend (`frontend/src/servicos/api.ts`):** `salvarToken` e `limparSessao` aplicam `SameSite=Lax` e `Secure` quando o protocolo é `https:`. O logout limpa `localStorage`, `sessionStorage` (incluindo contexto de acompanhante) e expira o cookie `vero_session`.

### 2.2 Autorização e controle de acesso (RF05, RF06)
- As rotas autenticadas de movimentações, contas a pagar, metas, resumo, assistente e acompanhante exigem token Bearer válido e vinculam os registros ao `usuario_id` (ou `titular_id` quando operando em modo acompanhante com permissão verificada).
- **Ressalva documentada para pós-v1.0.0:** os roteadores `backend/app/modulos/investimentos/router.py` e `backend/app/modulos/tempo_real/router.py` usam diretamente o usuário autenticado sem a camada de troca de titular do modo acompanhante. Não há vazamento de dados entre usuários distintos, pois continuam isolados pelo `usuario_id` do token, mas o acompanhante ainda não visualiza investimentos do titular.

### 2.3 Ferramentas automatizadas de segurança no CI
No commit `79b3fd9` (branch `dev`), o workflow `.github/workflows/security.yml` (execução `46417417121`) concluiu com sucesso em todos os jobs:
- **Bandit:** análise estática de segurança em Python (`backend/app`) sem achados de severidade alta.
- **Gitleaks:** varredura de segredos e chaves de API no histórico do repositório sem vazamentos detectados.
- **Trivy:** inspeção de vulnerabilidades em dependências e configuração de contêineres aprovada no pipeline.
- **Dependabot / CodeQL no fork:** a API de alertas do Dependabot encontra-se desabilitada no fork (`HTTP 403`), e a leitura de alertas CodeQL requer escopo administrativo de repositório. Recomenda-se habilitar Dependabot e CodeQL também no repositório oficial da disciplina (`FGA0138-MDS-Ajax/2026.2-T03-Allen`) para monitoramento contínuo.

### 2.4 Conformidade com a LGPD (Lei nº 13.709/2018)
- **Minimização de dados:** o cadastro solicita apenas nome, celular com DDD e e-mail (para recuperação de PIN).
- **Transparência em linguagem simples (RNF02 + RNF05):** foi publicada a página pública `/privacidade` (`frontend/src/pages/Privacidade/Privacidade.tsx`), acessível sem login e também por usuários autenticados, explicando:
  1. Quais dados o Vero guarda.
  2. Como o acesso é protegido (hash do PIN, biometria local via WebAuthn, tráfego criptografado).
  3. Descarte de áudios e fotos enviados pelo WhatsApp após processamento.
  4. Controle total do titular sobre convites e revogação de acompanhantes (RF06).
  5. Direitos do titular pela LGPD (consulta, correção e exclusão).
- **Ponto de ciência no cadastro:** a tela `/cadastro` exibe aviso claro com link acessível (alvo de toque mínimo de 48 px) para `/privacidade`, além do acesso direto na tela `/boas-vindas`.
- **Dados de demonstração:** nenhum dado real de terceiros é utilizado na apresentação ou nos testes automatizados; todos os cenários usam massa fictícia.

## 3. Conclusão
O requisito **RNF05** está **atendido para a release `v1.0.0`**, com pipeline de segurança verde, proteção de sessão endurecida no frontend e política de privacidade acessível em linguagem simples. As duas ressalvas operacionais (habilitação de Dependabot no repositório e suporte de modo acompanhante em `investimentos`/`tempo_real`) ficam registradas como melhorias incrementais pós-v1.0.0 sem bloqueio de segurança.
