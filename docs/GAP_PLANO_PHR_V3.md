# Gap: Plano PHR v3.0 vs implementação atual

Comparação entre o plano de desenvolvimento v3.0 (`/.cursor/plans/plano_desenvolvimento_phr_v3_f41ee0c5.plan.md`) e o estado atual do repositório.

---

## ✅ Já implementado (MVP – Fase 0 e Fase 1)

### Fase 0 — Preparação e base K8s
- Estrutura de diretórios: `api/`, `web/`, `k8s/` (base, charts/phr, argocd, security, sealed-secrets, monitoring)
- Scripts: `setup-vps.sh`, `install-k3s.sh` (hardening, K3s, TLS SAN)
- Base K8s: namespaces, cluster-issuer (Let's Encrypt), resource-quotas, limit-ranges, kustomization
- Helm Chart PHR: deployments (api, web, worker), services, Ingress Traefik, PostgreSQL, Redis, MinIO, ConfigMaps, CronJob backup, HPA, ServiceMonitor, network-policy
- ArgoCD: Application manifests (staging, production)
- CI/CD: GitHub Actions (ci-api: lint, build, **test** unitários, push; ci-web: lint, build, **E2E** Playwright, push)
- LGPD: `lgpd_consent_at` no schema e no registro; política citada no fluxo

### Backend (Fase 1.2 e 1.4)
- AuthModule: registro (LGPD), login, JWT (access + refresh), blacklist Redis, rate limit, **forgot-password**, **reset-password**
- MFA TOTP: setup, verify, disable, confirm-login (login em 2 etapas)
- UsersModule: GET/PATCH/DELETE `/users/me`, GET `/users/me/export`
- CategoriesModule: CRUD; seed com categorias padrão
- DocumentsModule: upload MinIO (AES-256-GCM), listagem, GET/DELETE, GET file
- ShareModule: criar link (token, expires, max_views), GET `/:token`, GET `/:token/file`
- AuditModule: log de ações sensíveis
- HealthModule: `/health/live`, `/health/ready`
- EmailModule: Resend, React Email (account-confirmation, password-reset, welcome), BullMQ, webhook (bounced/complained)

### PWA Next.js 15 (Fase 1.5)
- Next.js 15, App Router, TypeScript, Tailwind
- next-pwa, manifest.json, shortcuts (emergência, upload)
- Layout mobile-first, bottom nav (Início, Documentos, Upload, Avisos, Perfil)
- Telas: landing; login, registro, **esqueci/redefinir senha**; dashboard, documents (lista, [id], upload), emergency-card, share/[token], notifications, profile (perfil, segurança, privacidade)
- Câmera: captura com getUserMedia, fallback input file
- PWA install prompt (Android + instruções iOS)
- Estratégia offline (config em lib)
- Rota `/api/health` para probe K8s
- Compartilhar documento: criar link, presets (24h/7d/30d), copiar link
- Refresh token no front (fetchWithAuth com renovação em 401)

### Observabilidade (parcial 1.6)
- ServiceMonitor no chart; README em `k8s/monitoring` (Prometheus/Grafana)

### Testes (parcial 1.7)
- API: HealthController, AuthService, UsersService, DocumentsService, ShareService (28 unitários) + **health.integration.spec.ts** (2 testes HTTP com supertest); Jest com suporte a .tsx (templates de e-mail).
- PWA: E2E Playwright em `web/e2e/` (smoke: landing, login, redirect, forgot-password); `web/playwright.config.ts` com webServer dev.

---

## ❌ Ainda não implementado (gap para o plano)

### Obrigatório para MVP (Fase 1)

1. ~~**MFA obrigatório para export e exclusão (plano 1.3)**~~ **Implementado.**  
   - API: export (`POST /users/me/export`) e DELETE `/users/me` exigem código TOTP no body quando o usuário tem `mfaEnabled`.  
   - Web: em Privacidade, se MFA ativo, exige código antes de exportar; em Perfil, na exclusão de conta, exige código se MFA ativo.

2. ~~**Confirmar e-mail (plano 1.5)**~~ **Implementado.**  
   - Após registro é enfileirado e-mail de confirmação com link.  
   - `POST /auth/confirm-email` com `{ token }` atualiza `emailVerifiedAt`; token em Redis (24h).  
   - Página `/auth/confirm-email?token=...` chama a API e exibe sucesso ou erro.

3. ~~**share_target no manifest (plano 1.5)**~~ **Implementado.**  
   - `manifest.json` inclui `share_target` com `action: /documents/upload`, `method: POST`, `params.files` para `image/*` e `application/pdf`.

4. ~~**Templates de e-mail adicionais (plano 1.4)**~~ **Implementado.**  
   - Criados: security-alert, document-shared, data-export-ready, account-deletion.  
   - Uso: ShareService (document-shared ao criar link), UsersService (data-export-ready após export, account-deletion ao excluir conta), AuthService (security-alert após reset de senha).  
   - Reminder fica para Fase 2 (NotificationsModule).

5. **Testes (plano 1.7)** — parcial  
   - Unitários: HealthController, AuthService, UsersService, DocumentsService, ShareService (28 testes).  
   - **E2E Playwright (PWA):** smoke em `web/e2e/smoke.spec.ts`; rodado no CI (ci-web) após build.  
   - **Integração API:** `health.integration.spec.ts` — sobe HealthModule com Prisma mock, testa GET /health/live e /health/ready via supertest (30 testes no total).  
   - **CI:** api roda `npm test`; web roda `npm run test:e2e`.  
   - Pendente (opcional): integração API com DB/Redis reais (testcontainers).

6. **WebAuthn (plano 1.3 – opcional no MVP)**  
   - Plano: “WebAuthn (biometria/PIN) no PWA como opção de segundo fator ou desbloqueio”.  
   - Não implementado; pode ficar para pós-MVP.

### Infra / Ops (não é código do repo)

- Provisionar VPS de fato (hardening, K3s, namespaces, cert-manager, Sealed Secrets controller).
- Aplicar Sealed Secrets na VPS (valores reais de staging/production).
- Domínio e DNS (Cloudflare); certificados; go-live.
- Sentry (backend e frontend).
- Pentest básico (OWASP Top 10).
- Teste de restore do backup (CronJob já existe no chart).

### Fase 2+ (fora do MVP)

- OCR, NotificationsModule (lembretes, Web Push), assinatura (Stripe/Mercado Pago), etc. — conforme plano.

---

## Resumo: o produto está pronto?

- **Para um MVP “enxuto” em ambiente controlado:** sim: auth, documentos, categorias, compartilhamento, exportação LGPD, e-mails (registro, reset de senha, welcome), MFA TOTP, PWA com offline básico e deploy via Helm/ArgoCD estão cobertos.
- **Para considerar o MVP alinhado 100% ao plano v3.0:** faltam:
  - Testes de integração da API (DB/Redis ou testcontainers)  
  - Deploy real na VPS + DNS + Sentry + pentest (ops)  
  - WebAuthn (opcional, pós-MVP)

Recomendação: itens 1–5 do gap estão implementados (incl. E2E Playwright no PWA); seguir com testes de integração da API e infra para go-live.
