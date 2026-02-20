# Documentação PHR v3.0

## Estrutura do projeto

- **api/** — Backend NestJS (Prisma, Auth, Users, Documents, Categories, Share, Email, Audit, Health)
- **web/** — PWA Next.js 15 (mobile-first, next-pwa, manifest)
- **k8s/** — Kubernetes: base (namespaces, quotas), Helm chart PHR, ArgoCD, monitoring, sealed-secrets
- **scripts/** — Setup VPS (hardening, K3s)

## Deploy na VPS

1. **Provisionar VPS** (Ubuntu 24.04): usar `scripts/setup-vps.sh` e `scripts/install-k3s.sh`.
2. **Namespaces e base:** `kubectl apply -f k8s/base/`
3. **Cert-manager** (Let's Encrypt): instalar via Helm; aplicar `k8s/base/cluster-issuer.yaml`.
4. **Sealed Secrets:** instalar controller no cluster; gerar SealedSecret para `phr-secrets` com `kubeseal`.
5. **Helm install:** `helm install phr k8s/charts/phr -f k8s/charts/phr/values.yaml -f k8s/charts/phr/values-production.yaml -n phr --create-namespace`
6. **ArgoCD (opcional):** instalar ArgoCD no cluster; aplicar `k8s/argocd/app-phr-production.yaml` apontando para o repositório Git.

## Variáveis de ambiente (API)

Ver `api/.env.example`. Em produção, use Sealed Secrets com: DATABASE_URL, REDIS_URL, JWT_SECRET, ENCRYPTION_MASTER_KEY, RESEND_API_KEY, EMAIL_FROM, MINIO_ACCESS_KEY, MINIO_SECRET_KEY, etc.

## LGPD

- Consentimento no registro (`lgpd_consent_at`).
- Exportação de dados: `GET /v1/users/me/export`.
- Exclusão de conta: `DELETE /v1/users/me` (soft delete + job de hard delete em 30 dias).
- Auditoria: módulo Audit registra ações sensíveis.
