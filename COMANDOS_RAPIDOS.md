# 🚀 Comandos Rápidos - Criar .env no Servidor

## ⚡ Solução em 3 Passos

### 1. Conectar ao Servidor
```bash
ssh ignitor_online@136.111.4.62
```

### 2. Criar o Arquivo .env
```bash
# Ir para o diretório do projeto
cd /var/www/orkestrai-ui || cd ~/orkestrai-ui

# Criar arquivo .env
cat > .env << 'EOF'
NEXT_PUBLIC_API_BASE_URL=http://136.111.4.62:8001
NEXT_PUBLIC_SITE_URL=
NODE_ENV=production
EOF
```

### 3. Rebuild do Container
```bash
docker compose up -d --build
```

## ✅ Verificar se Funcionou
```bash
# Ver conteúdo do .env
cat .env

# Ver logs do container
docker compose logs -f orkestrai-ui
```

## 🎯 Pronto!

Agora acesse `http://136.111.4.62:3000` e teste o login/signup.

