#!/bin/bash
# Script para limpar cache do frontend em produção

set -e

echo "🧹 Limpando cache do frontend..."
echo "=================================="

# Cores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Verificar se estamos no diretório correto
if [ ! -f "docker-compose.prod.yml" ]; then
    echo -e "${RED}❌ Erro: docker-compose.prod.yml não encontrado${NC}"
    echo "Execute este script do diretório do frontend"
    exit 1
fi

echo -e "${YELLOW}⏳ Parando container do frontend...${NC}"
docker compose -f docker-compose.prod.yml stop ui || true

echo -e "${YELLOW}⏳ Removendo container antigo...${NC}"
docker compose -f docker-compose.prod.yml rm -f ui || true

echo -e "${YELLOW}⏳ Fazendo pull da imagem mais recente (sem cache)...${NC}"
docker pull ghcr.io/eliasantiago/orkestrai-ui:latest

echo -e "${YELLOW}⏳ Recriando container...${NC}"
docker compose -f docker-compose.prod.yml up -d --force-recreate --no-deps ui

echo -e "${YELLOW}⏳ Aguardando container iniciar...${NC}"
sleep 5

# Verificar se o container está rodando
if docker ps | grep -q orkestrai-ui; then
    echo -e "${GREEN}✅ Container iniciado com sucesso!${NC}"
    echo ""
    echo "📋 Últimas linhas dos logs:"
    docker logs --tail 20 orkestrai-ui
    echo ""
    echo -e "${GREEN}✅ Cache limpo! Acesse https://orkestrai.com.br/signin e pressione Ctrl+Shift+R${NC}"
else
    echo -e "${RED}❌ Erro: Container não está rodando${NC}"
    echo "📋 Logs do container:"
    docker logs orkestrai-ui
    exit 1
fi
