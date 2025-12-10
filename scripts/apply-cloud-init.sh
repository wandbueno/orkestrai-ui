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
    # Tentar usar caminho completo
    if [ -f "$HOME/google-cloud-sdk/bin/gcloud" ]; then
        export PATH="$HOME/google-cloud-sdk/bin:$PATH"
    else
        echo -e "${RED}❌ gcloud CLI não está instalado${NC}"
        echo ""
        echo "Instale o Google Cloud SDK:"
        echo "  https://cloud.google.com/sdk/docs/install"
        exit 1
    fi
fi

# Tentar detectar projeto atual do gcloud
CURRENT_PROJECT=$(gcloud config get-value project 2>/dev/null || echo "")

echo -e "${BLUE}📋 Informações da Instância${NC}"
echo ""

# Listar instâncias disponíveis para ajudar o usuário
if [ -n "$CURRENT_PROJECT" ]; then
    echo -e "${YELLOW}Instâncias disponíveis no projeto '$CURRENT_PROJECT':${NC}"
    gcloud compute instances list --project="$CURRENT_PROJECT" --format="table(name,zone,status)" 2>/dev/null || true
    echo ""
fi

# Solicitar informações
read -p "Nome da instância GCP [orkestrai-ui-vm]: " INSTANCE_NAME
INSTANCE_NAME=${INSTANCE_NAME:-orkestrai-ui-vm}

# Listar zonas disponíveis se projeto estiver configurado
if [ -n "$CURRENT_PROJECT" ]; then
    echo ""
    echo -e "${YELLOW}Zonas disponíveis no projeto '$CURRENT_PROJECT':${NC}"
    gcloud compute zones list --project="$CURRENT_PROJECT" --filter="name~us-central" --format="value(name)" 2>/dev/null | head -5 || echo "us-central1-a"
    echo ""
fi

read -p "Zona da instância [us-central1-a]: " ZONE
ZONE=${ZONE:-us-central1-a}

# Validar formato da zona (deve conter números)
if [[ ! "$ZONE" =~ [0-9] ]]; then
    echo -e "${YELLOW}⚠️  Aviso: A zona '$ZONE' parece estar incorreta (deve conter números, ex: us-central1-a)${NC}"
    read -p "Deseja continuar mesmo assim? [y/N]: " confirm_zone
    if [[ ! "$confirm_zone" =~ ^[Yy]$ ]]; then
        echo "Cancelado. Use uma zona válida como: us-central1-a"
        exit 1
    fi
fi

if [ -n "$CURRENT_PROJECT" ]; then
    echo ""
    echo -e "${BLUE}ℹ️  Projeto detectado no gcloud: $CURRENT_PROJECT${NC}"
    read -p "Projeto GCP [$CURRENT_PROJECT]: " PROJECT
    PROJECT=${PROJECT:-$CURRENT_PROJECT}
else
    read -p "Projeto GCP [chat-ui-478300]: " PROJECT
    PROJECT=${PROJECT:-chat-ui-478300}
fi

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
echo -e "${BLUE}🔄 Verificando instância...${NC}"

# Verificar se instância existe antes de aplicar
echo -e "${BLUE}🔍 Verificando instância '$INSTANCE_NAME' na zona '$ZONE'...${NC}"
if ! gcloud compute instances describe "$INSTANCE_NAME" \
    --zone="$ZONE" \
    --project="$PROJECT" &>/dev/null; then
    echo -e "${RED}❌ Instância '$INSTANCE_NAME' não encontrada na zona '$ZONE' do projeto '$PROJECT'${NC}"
    echo ""
    echo -e "${YELLOW}Instâncias disponíveis no projeto '$PROJECT':${NC}"
    gcloud compute instances list --project="$PROJECT" --format="table(name,zone,status)" || true
    echo ""
    echo -e "${YELLOW}💡 Dica: Verifique se a zona está correta. Exemplo: us-central1-a (com o número 1)${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Instância encontrada${NC}"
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
