#!/bin/bash
# Script completo para recriar configuração SSH do zero
# Execute este script no seu computador local

set -e  # Parar em caso de erro

echo "🔐 =========================================="
echo "🔐 RECRIAÇÃO COMPLETA DA CONFIGURAÇÃO SSH"
echo "🔐 =========================================="
echo ""

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configurações
SERVER_HOST="136.111.4.62"
SERVER_USER="ignitor_online"
KEY_NAME="gcp_deploy_key"
KEY_PATH="$HOME/.ssh/$KEY_NAME"
PUBLIC_KEY_PATH="$KEY_PATH.pub"

echo -e "${BLUE}📋 Configurações:${NC}"
echo "   Servidor: $SERVER_USER@$SERVER_HOST"
echo "   Chave: $KEY_PATH"
echo ""

# ==========================================
# PASSO 1: Backup da chave antiga (se existir)
# ==========================================
echo -e "${YELLOW}📦 PASSO 1: Fazendo backup da chave antiga (se existir)...${NC}"
if [ -f "$KEY_PATH" ]; then
    BACKUP_PATH="${KEY_PATH}.backup.$(date +%Y%m%d_%H%M%S)"
    cp "$KEY_PATH" "$BACKUP_PATH"
    echo -e "${GREEN}✅ Backup criado: $BACKUP_PATH${NC}"
else
    echo -e "${BLUE}ℹ️  Nenhuma chave antiga encontrada${NC}"
fi
echo ""

# ==========================================
# PASSO 2: Gerar nova chave SSH
# ==========================================
echo -e "${YELLOW}🔑 PASSO 2: Gerando nova chave SSH...${NC}"
if [ -f "$KEY_PATH" ]; then
    read -p "Chave já existe. Deseja sobrescrever? (s/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Ss]$ ]]; then
        echo -e "${BLUE}ℹ️  Mantendo chave existente${NC}"
    else
        rm -f "$KEY_PATH" "$PUBLIC_KEY_PATH"
        ssh-keygen -t ed25519 -C "github-actions-deploy" -f "$KEY_PATH" -N ""
        echo -e "${GREEN}✅ Nova chave gerada!${NC}"
    fi
else
    ssh-keygen -t ed25519 -C "github-actions-deploy" -f "$KEY_PATH" -N ""
    echo -e "${GREEN}✅ Nova chave gerada!${NC}"
fi
echo ""

# ==========================================
# PASSO 3: Mostrar chave pública
# ==========================================
echo -e "${YELLOW}📋 PASSO 3: Chave pública gerada:${NC}"
echo -e "${BLUE}---${NC}"
cat "$PUBLIC_KEY_PATH"
echo -e "${BLUE}---${NC}"
echo ""

# ==========================================
# PASSO 4: Conectar ao servidor e limpar chaves antigas
# ==========================================
echo -e "${YELLOW}🧹 PASSO 4: Limpando chaves antigas no servidor...${NC}"
echo -e "${BLUE}ℹ️  Você precisará se conectar ao servidor manualmente${NC}"
echo ""
echo "Execute no servidor (via SSH normal):"
echo -e "${GREEN}ssh $SERVER_USER@$SERVER_HOST${NC}"
echo ""
echo "Depois execute no servidor:"
echo -e "${GREEN}mkdir -p ~/.ssh${NC}"
echo -e "${GREEN}chmod 700 ~/.ssh${NC}"
echo -e "${GREEN}cp ~/.ssh/authorized_keys ~/.ssh/authorized_keys.backup.$(date +%Y%m%d)${NC}"
echo -e "${GREEN}grep -v 'github-actions-deploy' ~/.ssh/authorized_keys > ~/.ssh/authorized_keys.tmp && mv ~/.ssh/authorized_keys.tmp ~/.ssh/authorized_keys${NC}"
echo -e "${GREEN}chmod 600 ~/.ssh/authorized_keys${NC}"
echo ""
read -p "Pressione ENTER após executar os comandos no servidor..."
echo ""

# ==========================================
# PASSO 5: Adicionar nova chave pública ao servidor
# ==========================================
echo -e "${YELLOW}📤 PASSO 5: Adicionando nova chave pública ao servidor...${NC}"
read -p "Deseja adicionar automaticamente via ssh-copy-id? (S/n): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Nn]$ ]]; then
    if ssh-copy-id -i "$PUBLIC_KEY_PATH" "$SERVER_USER@$SERVER_HOST" 2>/dev/null; then
        echo -e "${GREEN}✅ Chave adicionada automaticamente!${NC}"
    else
        echo -e "${YELLOW}⚠️  Não foi possível adicionar automaticamente${NC}"
        echo ""
        echo "Adicione manualmente:"
        echo "1. Conecte-se ao servidor: ssh $SERVER_USER@$SERVER_HOST"
        echo "2. Execute no servidor:"
        echo -e "${GREEN}echo '$(cat $PUBLIC_KEY_PATH)' >> ~/.ssh/authorized_keys${NC}"
        echo -e "${GREEN}chmod 600 ~/.ssh/authorized_keys${NC}"
        read -p "Pressione ENTER após adicionar manualmente..."
    fi
else
    echo "Adicione manualmente:"
    echo "1. Conecte-se ao servidor: ssh $SERVER_USER@$SERVER_HOST"
    echo "2. Execute no servidor:"
    echo -e "${GREEN}echo '$(cat $PUBLIC_KEY_PATH)' >> ~/.ssh/authorized_keys${NC}"
    echo -e "${GREEN}chmod 600 ~/.ssh/authorized_keys${NC}"
    read -p "Pressione ENTER após adicionar manualmente..."
fi
echo ""

# ==========================================
# PASSO 6: Testar conexão SSH
# ==========================================
echo -e "${YELLOW}🧪 PASSO 6: Testando conexão SSH...${NC}"
if ssh -i "$KEY_PATH" -o ConnectTimeout=10 -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_HOST" "whoami" > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Conexão SSH funcionando!${NC}"
    echo -e "${GREEN}   Usuário conectado: $(ssh -i "$KEY_PATH" -o StrictHostKeyChecking=no "$SERVER_USER@$SERVER_HOST" 'whoami')${NC}"
else
    echo -e "${RED}❌ Conexão SSH falhou!${NC}"
    echo "   Verifique se a chave pública foi adicionada ao servidor"
    exit 1
fi
echo ""

# ==========================================
# PASSO 7: Mostrar chave privada para GitHub Secret
# ==========================================
echo -e "${YELLOW}📋 PASSO 7: Chave privada para GitHub Secret:${NC}"
echo ""
echo -e "${BLUE}1. Acesse: https://github.com/EliasSantiago/orkestrai-ui/settings/secrets/actions${NC}"
echo -e "${BLUE}2. Encontre ou crie o secret: GCP_SSH_KEY${NC}"
echo -e "${BLUE}3. Cole o conteúdo abaixo (TUDO, incluindo BEGIN e END):${NC}"
echo ""
echo -e "${GREEN}--- INÍCIO DA CHAVE PRIVADA ---${NC}"
cat "$KEY_PATH"
echo -e "${GREEN}--- FIM DA CHAVE PRIVADA ---${NC}"
echo ""
echo -e "${YELLOW}⚠️  IMPORTANTE:${NC}"
echo "   - Copie EXATAMENTE como está acima"
echo "   - Inclua as linhas BEGIN e END"
echo "   - Não adicione espaços extras"
echo "   - Mantenha todas as quebras de linha"
echo ""
read -p "Pressione ENTER após atualizar o GitHub Secret..."
echo ""

# ==========================================
# PASSO 8: Resumo final
# ==========================================
echo -e "${GREEN}✅ ==========================================${NC}"
echo -e "${GREEN}✅ CONFIGURAÇÃO SSH COMPLETA!${NC}"
echo -e "${GREEN}✅ ==========================================${NC}"
echo ""
echo -e "${BLUE}📝 Resumo:${NC}"
echo "   ✅ Chave SSH gerada: $KEY_PATH"
echo "   ✅ Chave pública adicionada ao servidor"
echo "   ✅ Conexão SSH testada e funcionando"
echo "   ✅ GitHub Secret atualizado (você fez manualmente)"
echo ""
echo -e "${YELLOW}🚀 Próximos passos:${NC}"
echo "   1. Faça um commit no repositório para testar o deploy"
echo "   2. Ou dispare o workflow manualmente no GitHub Actions"
echo ""
