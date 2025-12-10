#!/bin/bash
# Script para aplicar configuração Cloud-init na instância GCP
# Execute este script do seu computador local (não no servidor)

set -e

# Cores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔧 Aplicar Cloud-init na Instância GCP${NC}"
echo "=========================================="
echo ""

# Verificar se gcloud está instalado
if ! command -v gcloud &> /dev/null; then
    echo -e "${RED}❌ gcloud CLI não está instalado${NC}"
    echo ""
    echo "Instale o Google Cloud SDK:"
    echo "  https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Solicitar informações
read -p "Nome da instância GCP: " INSTANCE_NAME
read -p "Zona da instância (ex: us-central1-a): " ZONE
read -p "Projeto GCP: " PROJECT

# Verificar se arquivo cloud-init existe
CLOUD_INIT_FILE="cloud-init.yaml"
if [ ! -f "$CLOUD_INIT_FILE" ]; then
    echo -e "${RED}❌ Arquivo $CLOUD_INIT_FILE não encontrado${NC}"
    exit 1
fi

echo ""
echo -e "${YELLOW}📋 Configuração:${NC}"
echo "  Instância: $INSTANCE_NAME"
echo "  Zona: $ZONE"
echo "  Projeto: $PROJECT"
echo ""

read -p "Continuar? [y/N]: " confirm
if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
    echo "Cancelado."
    exit 0
fi

echo ""
echo -e "${BLUE}🔄 Aplicando configuração Cloud-init...${NC}"

# Aplicar metadata cloud-init na instância
gcloud compute instances add-metadata "$INSTANCE_NAME" \
    --zone="$ZONE" \
    --project="$PROJECT" \
    --metadata-from-file user-data="$CLOUD_INIT_FILE"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Cloud-init aplicado com sucesso!${NC}"
    echo ""
    echo -e "${YELLOW}⚠️  IMPORTANTE:${NC}"
    echo "  1. A configuração será aplicada no próximo boot"
    echo "  2. Para aplicar imediatamente, reinicie a instância:"
    echo ""
    echo -e "${BLUE}     gcloud compute instances reset $INSTANCE_NAME --zone=$ZONE --project=$PROJECT${NC}"
    echo ""
    echo "  3. Ou execute manualmente no servidor:"
    echo ""
    echo -e "${BLUE}     sudo /usr/local/bin/setup-ssh-keys.sh${NC}"
    echo ""
else
    echo -e "${RED}❌ Erro ao aplicar Cloud-init${NC}"
    exit 1
fi
