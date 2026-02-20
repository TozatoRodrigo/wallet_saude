# Sealed Secrets (PHR)

Coloque aqui os arquivos **SealedSecret** (criptografados) gerados com `kubeseal`.

Não commitar secrets em texto plano. Gerar a partir de um Secret local:

```bash
kubectl create secret generic phr-secrets \
  --namespace phr \
  --from-literal=DATABASE_URL="postgresql://..." \
  --from-literal=REDIS_URL="redis://..." \
  --from-literal=JWT_SECRET="..." \
  --from-literal=RESEND_API_KEY="re_..." \
  --dry-run=client -o yaml | \
  kubeseal --format yaml > phr-secrets-production.yaml
```

Arquivos esperados (após configuração):

- `phr-secrets-staging.yaml`
- `phr-secrets-production.yaml`
