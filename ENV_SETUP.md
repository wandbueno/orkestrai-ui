# Configuração de Variáveis de Ambiente

## 📋 Resumo

O Next.js precisa de variáveis de ambiente em **dois momentos**:
1. **Build time** (compilação) - Variáveis `NEXT_PUBLIC_*` são embutidas no código
2. **Runtime** (execução) - Variáveis do servidor são lidas em tempo de execução

## 🔧 Como Funciona Agora

O workflow do GitHub Actions foi configurado para:

1. **Criar automaticamente** o arquivo `.env.production` no servidor
2. **Usar secrets do GitHub** para preencher as variáveis
3. **Atualizar** o arquivo a cada deploy

## ⚙️ Configuração no GitHub

### 1. Adicionar Secret no GitHub

1. Vá para: `Settings` → `Secrets and variables` → `Actions`
2. Clique em `New repository secret`
3. Adicione:
   - **Name**: `NEXT_PUBLIC_API_BASE_URL`
   - **Value**: URL da sua API (ex: `http://seu-servidor:8001` ou `https://api.seudominio.com`)

### 2. Variáveis Disponíveis

| Variável | Onde é Usada | Quando é Necessária |
|----------|-------------|---------------------|
| `NEXT_PUBLIC_API_BASE_URL` | Cliente e Servidor | Build time + Runtime |
| `NODE_ENV` | Servidor | Build time (automático) |

## 🚀 Opções de Configuração

### Opção 1: Usar GitHub Secrets (Recomendado) ✅

**Vantagens:**
- ✅ Automático a cada deploy
- ✅ Seguro (não fica no código)
- ✅ Fácil de atualizar

**Como fazer:**
1. Adicione `NEXT_PUBLIC_API_BASE_URL` como secret no GitHub
2. O workflow criará/atualizará o `.env.production` automaticamente

### Opção 2: Criar Manualmente no Servidor

**Quando usar:**
- Se não quiser usar GitHub Secrets
- Se precisar de variáveis específicas do servidor

**Como fazer:**
```bash
# SSH no servidor
ssh usuario@seu-servidor

# Ir para o diretório do projeto
cd /var/www/orkestrai-ui  # ou seu caminho

# Criar arquivo .env.production
nano .env.production
```

**Conteúdo do arquivo:**
```env
NODE_ENV=production
NEXT_PUBLIC_API_BASE_URL=http://seu-servidor-api:8001
```

### Opção 3: Usar PM2 Ecosystem (Avançado)

Criar arquivo `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'orkestrai-ui',
    script: 'npm',
    args: 'start',
    env: {
      NODE_ENV: 'production',
      NEXT_PUBLIC_API_BASE_URL: 'http://seu-servidor-api:8001'
    }
  }]
}
```

## 📝 Exemplo de URLs

### Desenvolvimento Local
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8001
```

### Servidor com IP
```env
NEXT_PUBLIC_API_BASE_URL=http://192.168.1.100:8001
```

### Servidor com Domínio
```env
NEXT_PUBLIC_API_BASE_URL=https://api.seudominio.com
# ou
NEXT_PUBLIC_API_BASE_URL=http://api.seudominio.com:8001
```

## ⚠️ Importante

1. **Variáveis `NEXT_PUBLIC_*`** são públicas e aparecem no código JavaScript do cliente
2. **Não coloque** senhas ou tokens secretos em `NEXT_PUBLIC_*`
3. **Reconstrua** a aplicação após mudar variáveis `NEXT_PUBLIC_*`:
   ```bash
   npm run build
   pm2 restart orkestrai-ui
   ```

## 🔍 Verificar Configuração

### No Servidor:
```bash
# Ver conteúdo do .env.production
cat .env.production

# Ver variáveis do PM2
pm2 env orkestrai-ui

# Ver logs
pm2 logs orkestrai-ui
```

### No Browser:
Abra o console do navegador e digite:
```javascript
console.log(process.env.NEXT_PUBLIC_API_BASE_URL)
```

## 🐛 Troubleshooting

### Problema: API não conecta
- ✅ Verifique se `NEXT_PUBLIC_API_BASE_URL` está correto
- ✅ Verifique se a API está rodando
- ✅ Verifique firewall/portas

### Problema: Variável não aparece
- ✅ Reconstrua a aplicação: `npm run build`
- ✅ Reinicie o PM2: `pm2 restart orkestrai-ui`
- ✅ Verifique se o arquivo `.env.production` existe

### Problema: Build falha
- ✅ Verifique se o secret está configurado no GitHub
- ✅ Verifique os logs do GitHub Actions

