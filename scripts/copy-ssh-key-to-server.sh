#!/bin/bash
# Script para copiar chave SSH pública para o servidor e configurar
# Execute este script do seu computador local (não no servidor)

set -e

# Cores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}🔑 Copiar Chave SSH para Servidor GCP${NC}"
echo "=========================================="
echo ""

# Verificar se gcloud está instalado
if ! command -v gcloud &> /dev/null; then
    echo -e "${RED}❌ gcloud CLI não está instalado${NC}"
    exit 1
fi

# Valores padrão (ajuste conforme necessário)
INSTANCE_NAME="${1:-orkestrai-ui-vm1}"
ZONE="${2:-us-central1-a}"
PROJECT="${3:-chat-ui-478300}"
KEY_PATH="${4:-$HOME/.ssh/gcp_deploy_key.pub}"

# Verificar se arquivo de chave existe
if [ ! -f "$KEY_PATH" ]; then
    echo -e "${RED}❌ Arquivo de chave não encontrado: $KEY_PATH${NC}"
    exit 1
fi

echo -e "${YELLOW}📋 Configuração:${NC}"
echo "  Instância: $INSTANCE_NAME"
echo "  Zona: $ZONE"
echo "  Projeto: $PROJECT"
echo "  Chave: $KEY_PATH"
echo ""

read -p "Continuar? [y/N]: " confirm
if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
    echo "Cancelado."
    exit 0
fi

echo ""
echo -e "${BLUE}📤 Passo 1: Copiando chave pública para o servidor...${NC}"

# Copiar arquivo .pub para o servidor
gcloud compute scp "$KEY_PATH" "${INSTANCE_NAME}:~/.ssh/" \
    --zone="$ZONE" \
    --project="$PROJECT"

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Erro ao copiar chave para o servidor${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Chave copiada com sucesso${NC}"
echo ""

echo -e "${BLUE}🔧 Passo 2: Configurando SSH no servidor...${NC}"

# Executar setup no servidor
gcloud compute ssh "$INSTANCE_NAME" \
    --zone="$ZONE" \
    --project="$PROJECT" \
    --command="
        mkdir -p ~/.ssh
        chmod 700 ~/.ssh
        touch ~/.ssh/authorized_keys
        chmod 600 ~/.ssh/authorized_keys
        
        # Adicionar chave pública ao authorized_keys
        KEY_FILE=~/.ssh/$(basename \"$KEY_PATH\")
        if [ -f \"\$KEY_FILE\" ]; then
            KEY_CONTENT=\$(cat \"\$KEY_FILE\")
            if ! grep -qF \"\$KEY_CONTENT\" ~/.ssh/authorized_keys 2>/dev/null; then
                echo \"\$KEY_CONTENT\" >> ~/.ssh/authorized_keys
                echo '✅ Chave adicionada ao authorized_keys'
            else
                echo '⚠️  Chave já existe em authorized_keys'
            fi
            rm -f \"\$KEY_FILE\"
        fi
        
        # Ajustar permissões
        chmod 600 ~/.ssh/authorized_keys
        chmod 700 ~/.ssh
        
        echo ''
        echo '📋 Chaves autorizadas:'
        cat ~/.ssh/authorized_keys
    "

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}✅ Configuração SSH concluída com sucesso!${NC}"
    echo ""
    echo -e "${YELLOW}📝 Teste a conexão:${NC}"
    echo -e "   ${BLUE}ssh -i ~/.ssh/gcp_deploy_key ignitor_online@136.111.4.62${NC}"
else
    echo -e "${RED}❌ Erro ao configurar SSH no servidor${NC}"
    exit 1
fi
