# Troubleshooting: Erro "fetch failed" no Login/Signup

## 🔍 Problema

Após o deploy, ao tentar fazer login ou criar uma conta, aparece o erro:
- **"Hmm... Something went wrong."**
- **"fetch failed"**

## 🔧 Causa

O frontend não consegue se conectar ao backend porque a variável `NEXT_PUBLIC_API_BASE_URL` não está configurada corretamente ou o backend não está acessível.

## ✅ Solução

### Passo 1: Configurar o Secret no GitHub

1. Vá para: **Settings** → **Secrets and variables** → **Actions**
2. Clique em **New repository secret**
3. Adicione:
   - **Name**: `NEXT_PUBLIC_API_BASE_URL`
   - **Value**: `http://136.111.4.62:8001` (ou o IP do seu servidor onde o backend está rodando)

### Passo 2: Verificar se o Backend está Rodando

No servidor, execute:

```bash
# Verificar se o container do backend está rodando
docker ps | grep orkestrai-api

# Se não estiver rodando, iniciar
cd /caminho/do/backend
docker compose up -d

# Verificar logs
docker logs orkestrai-api
```

### Passo 3: Verificar Conectividade

No servidor, teste se o backend está acessível:

```bash
# Testar se o backend responde
curl http://136.111.4.62:8001/docs

# Ou testar o endpoint de health
curl http://136.111.4.62:8001/health
```

### Passo 4: Re-fazer o Deploy

Após configurar o secret:

1. Faça um commit qualquer (ou force push) para triggerar o deploy
2. Ou vá em **Actions** → **Deploy to GCP** → **Run workflow**

### Passo 5: Verificar Variáveis no Servidor

Após o deploy, no servidor:

```bash
cd /var/www/orkestrai-ui  # ou seu caminho de deploy
cat .env | grep NEXT_PUBLIC_API_BASE_URL
```

Deve mostrar:
```
NEXT_PUBLIC_API_BASE_URL=http://136.111.4.62:8001
```

## 🐛 Debug

### Verificar Logs do Frontend

```bash
# No servidor
docker logs orkestrai-ui

# Ou se estiver usando docker-compose
docker compose logs orkestrai-ui
```

### Verificar se a Variável Está no Build

O Next.js embute variáveis `NEXT_PUBLIC_*` durante o build. Para verificar:

1. Acesse: `http://136.111.4.62:3000`
2. Abra o console do navegador (F12)
3. Digite: `console.log(process.env.NEXT_PUBLIC_API_BASE_URL)`

Deve mostrar: `http://136.111.4.62:8001`

### Verificar Rede Docker

Se o backend e frontend estão em containers diferentes, verifique se estão na mesma rede:

```bash
# Ver redes Docker
docker network ls

# Ver detalhes da rede
docker network inspect orkestrai-network
docker network inspect agents_network
```

**Nota:** Se os containers estão em redes diferentes, você precisa usar o IP do host (`136.111.4.62`) em vez de `localhost`.

## 📝 Valores Recomendados

| Ambiente | NEXT_PUBLIC_API_BASE_URL |
|----------|-------------------------|
| Desenvolvimento Local | `http://localhost:8001` |
| Servidor com IP | `http://136.111.4.62:8001` |
| Servidor com Domínio | `http://api.seudominio.com:8001` ou `https://api.seudominio.com` |

## ⚠️ Importante

- Variáveis `NEXT_PUBLIC_*` são **embutidas no código durante o build**
- Se você mudar o secret, precisa **re-fazer o deploy** para que a mudança tenha efeito
- O valor padrão (`http://localhost:8001`) só funciona em desenvolvimento local

## 🔄 Após Corrigir

1. Configure o secret `NEXT_PUBLIC_API_BASE_URL` no GitHub
2. Faça um novo deploy
3. Teste login/signup novamente

Se ainda não funcionar, verifique os logs do frontend e backend para mais detalhes.

