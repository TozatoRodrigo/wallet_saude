#!/usr/bin/env bash
# Setup inicial da VPS para PHR (hardening + K3s)
# Executar como root ou com sudo. Recomenda-se criar usuário deployer antes.

set -e

echo "[1/6] Criando usuário deployer (se não existir)..."
id -u deployer &>/dev/null || useradd -m -s /bin/bash deployer
mkdir -p /home/deployer/.ssh
chmod 700 /home/deployer/.ssh
# Coloque a chave pública em /home/deployer/.ssh/authorized_keys
chown -R deployer:deployer /home/deployer/.ssh

echo "[2/6] Configurando SSH (desabilitar root login e senha)..."
sed -i 's/^#*PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sed -i 's/^#*PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
# systemctl reload sshd  # Descomente após colocar chave no deployer

echo "[3/6] UFW: portas 80, 443, 22..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "[4/6] Instalando K3s..."
curl -sfL https://get.k3s.io | sh -s - \
  --write-kubeconfig-mode 644 \
  --disable servicelb \
  --disable local-storage

echo "[5/6] Configurando kubeconfig para deployer..."
mkdir -p /home/deployer/.kube
cp /etc/rancher/k3s/k3s.yaml /home/deployer/.kube/config
chown -R deployer:deployer /home/deployer/.kube

echo "[6/6] Instalando Helm..."
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

echo "Próximos passos:"
echo "1. Colocar chave SSH em /home/deployer/.ssh/authorized_keys"
echo "2. Testar login: ssh deployer@<IP>"
echo "3. Executar: kubectl get nodes (como deployer)"
echo "4. Instalar cert-manager e Sealed Secrets no cluster"
