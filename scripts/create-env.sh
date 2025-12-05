#!/bin/bash

# Script para criar arquivo .env no servidor
# Uso: ./scripts/create-env.sh [API_URL] [SITE_URL]

set -e

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🔧 Criando arquivo .env para produção${NC}"
echo ""

# Obter valores dos argumentos ou usar padrões
API_URL="${1:-http://136.111.4.62:8001}"
SITE_URL="${2:-}"

# Verificar se estamos no diretório correto
if [ ! -f "docker-compose.yml" ]; then
    echo -e "${RED}❌ Erro: docker-compose.yml não encontrado${NC}"
    echo "   Execute este script no diretório raiz do projeto (onde está docker-compose.yml)"
    exit 1
fi

# Verificar se .env já existe
if [ -f ".env" ]; then
    echo -e "${YELLOW}⚠️  Arquivo .env já existe${NC}"
    read -p "Deseja sobrescrever? (s/N): " -n 1 -r
    echo ""
    if [[ ! $REPLY =~ ^[Ss]$ ]]; then
        echo "Cancelado."
        exit 0
    fi
    echo ""
fi

# Criar arquivo .env
echo -e "${BLUE}📝 Criando arquivo .env...${NC}"
cat > .env << EOF
# Variáveis de Build (NEXT_PUBLIC_* são embutidas no código durante o build)
# IMPORTANTE: Estas variáveis são usadas durante o build do Docker
# Se você mudar estas variáveis, precisa fazer rebuild: docker compose up -d --build
NEXT_PUBLIC_API_BASE_URL=${API_URL}
NEXT_PUBLIC_SITE_URL=${SITE_URL}

# Variáveis de Runtime (não NEXT_PUBLIC_*)
NODE_ENV=production
EOF

echo -e "${GREEN}✅ Arquivo .env criado com sucesso!${NC}"
echo ""
echo "Conteúdo do arquivo:"
echo "==================="
cat .env
echo ""
echo -e "${YELLOW}⚠️  IMPORTANTE:${NC}"
echo "   - Se você mudou NEXT_PUBLIC_API_BASE_URL, precisa fazer rebuild:"
echo "     docker compose up -d --build"
echo ""
echo -e "${GREEN}✅ Pronto! Agora você pode fazer o rebuild do container:${NC}"
echo "   docker compose up -d --build"

