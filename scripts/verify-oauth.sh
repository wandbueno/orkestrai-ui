#!/bin/bash
# Script para verificar se OAuth está configurado corretamente em produção

set -e

echo "🔍 Verificando configuração OAuth em produção..."
echo "================================================"

CONTAINER_NAME="orkestrai-ui"

# Verificar se container está rodando
if ! docker ps | grep -q "$CONTAINER_NAME"; then
    echo "❌ Container $CONTAINER_NAME não está rodando"
    exit 1
fi

echo "✅ Container está rodando"
echo ""

# Verificar allowOauth no código
echo "📋 Verificando allowOauth em settings.ts:"
docker exec "$CONTAINER_NAME" cat /app/utils/auth-helpers/settings.ts | grep -E "allowOauth|const allowOauth" || echo "❌ Arquivo não encontrado"
echo ""

# Verificar se componente OauthSignIn existe
echo "📋 Verificando componente OauthSignIn:"
if docker exec "$CONTAINER_NAME" test -f /app/components/auth-ui/OauthSignIn.tsx; then
    echo "✅ Componente OauthSignIn.tsx existe"
    docker exec "$CONTAINER_NAME" cat /app/components/auth-ui/OauthSignIn.tsx | head -30
else
    echo "❌ Componente OauthSignIn.tsx não encontrado"
fi
echo ""

# Verificar se rota de callback existe
echo "📋 Verificando rota de callback:"
if docker exec "$CONTAINER_NAME" test -f /app/app/api/auth/callback/google/route.ts; then
    echo "✅ Rota de callback existe"
else
    echo "❌ Rota de callback não encontrada"
fi
echo ""

# Verificar logs recentes
echo "📋 Últimas 50 linhas dos logs (procurando por erros):"
docker logs --tail 50 "$CONTAINER_NAME" 2>&1 | grep -i -E "(error|oauth|google|auth)" || echo "Nenhum log relevante encontrado"
echo ""

# Verificar variáveis de ambiente
echo "📋 Variáveis de ambiente relacionadas:"
docker exec "$CONTAINER_NAME" env | grep -i -E "(NEXT_PUBLIC|NODE_ENV|API)" || echo "Nenhuma variável relevante encontrada"
echo ""

echo "✅ Verificação concluída"
