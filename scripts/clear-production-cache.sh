#!/bin/bash
# Script para limpar cache do Next.js em produção
# Execute este script após fazer deploy para garantir que o cache seja limpo

set -e

echo "🧹 Limpeza de cache do Next.js em produção"
echo "=========================================="

CONTAINER_NAME="orkestrai-ui"
COMPOSE_FILE="docker-compose.prod.yml"

# Verificar se docker compose está disponível
if docker compose version >/dev/null 2>&1; then
    COMPOSE_CMD="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
    COMPOSE_CMD="docker-compose"
else
    echo "❌ Erro: docker compose não está instalado"
    exit 1
fi

# Verificar se o container existe
if ! docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo "⚠️  Container ${CONTAINER_NAME} não encontrado"
    echo "💡 Execute o deploy primeiro"
    exit 1
fi

echo "⏳ Parando container..."
$COMPOSE_CMD -f "$COMPOSE_FILE" stop "$CONTAINER_NAME" || true

echo "⏳ Removendo container antigo..."
$COMPOSE_CMD -f "$COMPOSE_FILE" rm -f "$CONTAINER_NAME" || true

echo "🗑️  Limpando volumes e cache..."
# Remover pasta .next se existir no volume
docker volume ls | grep -q "orkestrai.*next" && docker volume rm $(docker volume ls | grep "orkestrai.*next" | awk '{print $2}') || true

echo "🚀 Recriando container com --force-recreate..."
$COMPOSE_CMD -f "$COMPOSE_FILE" up -d --force-recreate --no-deps --build "$CONTAINER_NAME"

echo "🔄 Recarregando Nginx..."
$COMPOSE_CMD -f "$COMPOSE_FILE" exec -T nginx nginx -s reload || true

echo "⏳ Aguardando container iniciar..."
sleep 10

# Verificar se está rodando
if docker ps | grep -q "$CONTAINER_NAME"; then
    echo "✅ Cache limpo com sucesso!"
    echo ""
    echo "📋 Status do container:"
    docker ps | grep "$CONTAINER_NAME"
    echo ""
    echo "💡 Dica: Limpe também o cache do navegador (Ctrl+Shift+Delete)"
else
    echo "❌ Erro: Container não está rodando"
    exit 1
fi
