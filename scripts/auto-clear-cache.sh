#!/bin/bash
# Script automático para limpar cache do Next.js em produção
# Este script é executado automaticamente durante o deploy

set -e

echo "🧹 Limpeza automática de cache do Next.js"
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

# Parar container
echo "⏳ Parando container..."
$COMPOSE_CMD -f "$COMPOSE_FILE" stop "$CONTAINER_NAME" || true

# Remover container
echo "⏳ Removendo container antigo..."
$COMPOSE_CMD -f "$COMPOSE_FILE" rm -f "$CONTAINER_NAME" || true

# Limpar cache do Next.js dentro do container (se existir)
# Nota: Em modo standalone, o cache é mínimo, mas limpamos para garantir
echo "⏳ Limpando cache interno..."

# Recriar container com --force-recreate para garantir limpeza completa
echo "🚀 Recriando container..."
$COMPOSE_CMD -f "$COMPOSE_FILE" up -d --force-recreate --no-deps "$CONTAINER_NAME"

# Recarregar Nginx para aplicar headers de no-cache
echo "🔄 Recarregando Nginx..."
$COMPOSE_CMD -f "$COMPOSE_FILE" exec -T nginx nginx -s reload || true

# Aguardar container ficar pronto
echo "⏳ Aguardando container iniciar..."
sleep 5

# Verificar se está rodando
if docker ps | grep -q "$CONTAINER_NAME"; then
    echo "✅ Cache limpo com sucesso!"
    echo "📋 Status do container:"
    docker ps | grep "$CONTAINER_NAME"
else
    echo "❌ Erro: Container não está rodando"
    exit 1
fi
