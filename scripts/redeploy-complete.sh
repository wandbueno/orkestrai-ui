#!/bin/bash
# Script para fazer redeploy completo - limpa tudo e recria do zero
# Execute: bash scripts/redeploy-complete.sh

set -e

DEPLOY_PATH="${DEPLOY_PATH:-$HOME/orkestrai-ui}"
REPO_URL="${REPO_URL:-https://github.com/EliasSantiago/orkestrai-ui.git}"

echo "🔧 Redeploy Completo - Limpando tudo e recriando do zero"
echo "========================================================"
echo "Diretório: $DEPLOY_PATH"
echo "Repositório: $REPO_URL"
echo ""

cd "$DEPLOY_PATH" 2>/dev/null || {
    echo "Criando diretório $DEPLOY_PATH..."
    mkdir -p "$DEPLOY_PATH"
    cd "$DEPLOY_PATH"
}

# Verificar Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker não encontrado!"
    exit 1
fi

# 1. Parar e remover containers
echo "📦 Passo 1: Parando e removendo containers..."
docker compose down -v --remove-orphans 2>/dev/null || docker-compose down -v --remove-orphans 2>/dev/null || true
docker stop orkestrai-ui 2>/dev/null || true
docker rm orkestrai-ui 2>/dev/null || true

# 2. Remover todas as imagens relacionadas
echo "🗑️  Passo 2: Removendo imagens Docker..."
docker rmi orkestrai-ui:latest 2>/dev/null || true
docker images | grep orkestrai-ui | awk '{print $3}' | xargs -r docker rmi -f 2>/dev/null || true

# 3. Limpar cache de build
echo "🧹 Passo 3: Limpando cache de build..."
docker builder prune -af || true

# 4. Limpar diretório (backup do .env se existir)
echo "📁 Passo 4: Limpando diretório do projeto..."
if [ -f ".env" ]; then
    echo "Backup do .env criado em .env.backup"
    cp .env .env.backup
fi

# Remover tudo exceto .env.backup
find . -mindepth 1 -maxdepth 1 ! -name '.env.backup' -exec rm -rf {} + 2>/dev/null || true

# 5. Clonar repositório novamente
echo "📥 Passo 5: Clonando repositório..."
git clone "$REPO_URL" .
git checkout main

# 6. Restaurar .env se existir backup
if [ -f ".env.backup" ]; then
    echo "Restaurando .env do backup..."
    mv .env.backup .env
else
    echo "⚠️  Arquivo .env não encontrado. Você precisará criá-lo manualmente."
fi

# 7. Verificar .env
if [ ! -f ".env" ]; then
    echo "❌ ERRO: Arquivo .env não encontrado!"
    echo "Crie o arquivo .env com as variáveis necessárias antes de continuar."
    exit 1
fi

# 8. Build sem cache
echo "🔨 Passo 6: Fazendo build completo (sem cache)..."
docker compose build --no-cache --pull || docker-compose build --no-cache --pull

# 9. Iniciar container
echo "🚀 Passo 7: Iniciando container..."
docker compose up -d || docker-compose up -d

# 10. Aguardar e verificar
echo "⏳ Aguardando container iniciar..."
sleep 10

echo "📊 Status do container:"
docker compose ps || docker-compose ps

echo ""
echo "✅ Redeploy completo finalizado!"
echo "Verifique os logs com: docker compose logs -f"
