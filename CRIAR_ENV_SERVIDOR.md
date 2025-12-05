# Como Criar o Arquivo .env no Servidor

## 🎯 Problema

Se você está tendo erros de conexão (fetch failed) no login/signup, provavelmente o arquivo `.env` não existe no servidor ou está com valores incorretos.

## ✅ Solução Rápida

### Opção 1: Criar Manualmente (Mais Rápido)

1. **Conecte-se ao servidor via SSH:**
   ```bash
   ssh ignitor_online@136.111.4.62
   ```

2. **Vá para o diretório do projeto:**
   ```bash
   cd /var/www/orkestrai-ui
   # OU se estiver em outro lugar:
   cd ~/orkestrai-ui
   ```

3. **Crie o arquivo .env:**
   ```bash
   nano .env
   ```

4. **Cole o seguinte conteúdo:**
   ```env
   # Variáveis de Build (NEXT_PUBLIC_* são embutidas no código durante o build)
   NEXT_PUBLIC_API_BASE_URL=http://136.111.4.62:8001
   NEXT_PUBLIC_SITE_URL=

   # Variáveis de Runtime (não NEXT_PUBLIC_*)
   NODE_ENV=production
   ```

5. **Salve e saia:** `Ctrl+X`, depois `Y`, depois `Enter`

6. **Faça rebuild do container:**
   ```bash
   docker compose up -d --build
   ```

### Opção 2: Usar o Script Automático

1. **Conecte-se ao servidor:**
   ```bash
   ssh ignitor_online@136.111.4.62
   ```

2. **Vá para o diretório do projeto:**
   ```bash
   cd /var/www/orkestrai-ui
   # OU
   cd ~/orkestrai-ui
   ```

3. **Execute o script:**
   ```bash
   # Com valores padrão (http://136.111.4.62:8001)
   ./scripts/create-env.sh

   # OU com valores customizados
   ./scripts/create-env.sh http://136.111.4.62:8001 http://seudominio.com
   ```

4. **Faça rebuild:**
   ```bash
   docker compose up -d --build
   ```

## 🔍 Verificar se Funcionou

1. **Verificar se o arquivo existe:**
   ```bash
   cat .env
   ```

2. **Verificar se o container está usando as variáveis:**
   ```bash
   docker compose config
   ```

3. **Ver logs do container:**
   ```bash
   docker compose logs orkestrai-ui
   ```

4. **Testar a aplicação:**
   - Acesse: `http://136.111.4.62:3000`
   - Tente fazer login/signup

## ⚠️ Importante

- **NEXT_PUBLIC_API_BASE_URL** deve apontar para onde o backend está rodando
- Se o backend está no mesmo servidor na porta 8001, use: `http://136.111.4.62:8001`
- Se o backend está em outro servidor, use o IP/domínio desse servidor
- **Após criar/alterar o .env, sempre faça rebuild:** `docker compose up -d --build`

## 🐛 Troubleshooting

### O arquivo .env não está sendo usado

Verifique se o `docker-compose.yml` está lendo o arquivo `.env`. Ele deve estar na mesma pasta do `docker-compose.yml`.

### O container ainda não funciona após criar o .env

1. **Pare o container:**
   ```bash
   docker compose down
   ```

2. **Remova a imagem antiga:**
   ```bash
   docker rmi orkestrai-ui:latest
   ```

3. **Faça rebuild completo:**
   ```bash
   docker compose up -d --build
   ```

### Verificar se o backend está acessível

```bash
# Testar se o backend responde
curl http://136.111.4.62:8001/docs

# Ou testar o health check
curl http://136.111.4.62:8001/health
```

Se não responder, o backend pode não estar rodando. Verifique:
```bash
docker ps | grep orkestrai-api
```

## 📝 Valores Recomendados

| Ambiente | NEXT_PUBLIC_API_BASE_URL |
|----------|-------------------------|
| Servidor atual | `http://136.111.4.62:8001` |
| Backend em outro servidor | `http://IP_DO_BACKEND:8001` |
| Com domínio | `https://api.seudominio.com` |

