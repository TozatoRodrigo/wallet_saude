#!/usr/bin/env bash
# Instala K3s com TLS SAN para domínios (ajuste WEB_HOST e API_HOST)
set -e

WEB_HOST="${WEB_HOST:-phr.example.com}"
API_HOST="${API_HOST:-api.phr.example.com}"

curl -sfL https://get.k3s.io | sh -s - \
  --write-kubeconfig-mode 644 \
  --disable servicelb \
  --disable local-storage \
  --tls-san "$WEB_HOST" \
  --tls-san "$API_HOST"

echo "K3s instalado. Configure o kubeconfig para o usuário que fará deploy."
