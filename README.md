# PHR — Personal Health Record (v3.0)

Sistema web-first de prontuário pessoal de saúde: PWA Next.js 15 + API NestJS, orquestração K3s, e-mails via Resend.

## Estrutura do repositório

- **`api/`** — Backend NestJS (auth, users, documents, categories, share, email, audit, health)
- **`web/`** — PWA Next.js 15 (mobile-first, next-pwa, shadcn/ui)
- **`k8s/`** — Manifests Kubernetes: base, Helm chart PHR, ArgoCD, monitoring, sealed-secrets

## Pré-requisitos

- Node.js 20+
- pnpm (recomendado) ou npm
- Docker (para build de imagens)
- kubectl + Helm (para deploy em K3s)

## Desenvolvimento local

### API

```bash
cd api
pnpm install
cp .env.example .env
pnpm run migration:run
pnpm run start:dev
```

### Web

```bash
cd web
pnpm install
cp .env.example .env.local
pnpm run dev
```

### Variáveis de ambiente

Ver `.env.example` em `api/` e `web/` para as variáveis necessárias.

## Deploy (K3s)

1. Provisionar VPS e instalar K3s (ver `scripts/` e documentação em `docs/`).
2. Configurar Sealed Secrets e aplicar `k8s/base` e `k8s/charts/phr` (ou usar ArgoCD).
3. Build e push de imagens via GitHub Actions para ghcr.io; ArgoCD faz sync do chart.

## Documentação

- Plano de desenvolvimento: ver documento "Plano de Desenvolvimento v3.0" (anexo ou `docs/`).
- LGPD: política de privacidade e termos de uso em conformidade.
