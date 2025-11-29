# 🚀 Guia Completo de Deploy com Docker e Docker Compose

Este guia fornece instruções passo a passo para configurar o deploy automático do frontend Orkestrai UI usando Docker e Docker Compose.

---

## 📋 Índice

1. [Pré-requisitos](#pré-requisitos)
2. [Configuração no GitHub Actions](#configuração-no-github-actions)
3. [Configuração no Servidor GCP](#configuração-no-servidor-gcp)
4. [Variáveis de Ambiente](#variáveis-de-ambiente)
5. [Testando o Deploy](#testando-o-deploy)
6. [Troubleshooting](#troubleshooting)

---

## 🔧 Pré-requisitos

- Servidor GCP (Ubuntu/Debian) com acesso SSH
- Repositório GitHub configurado
- Acesso ao repositório para configurar secrets

---

## 🔐 Configuração no GitHub Actions

### Passo 1: Acessar Secrets do GitHub

1. Vá para o seu repositório no GitHub
2. Clique em **Settings** → **Secrets and variables** → **Actions**
3. Clique em **New repository secret** para cada variável abaixo

### Passo 2: Configurar Secrets Obrigatórios

Adicione os seguintes secrets:

#### 🔴 Obrigatórios

| Nome do Secret | Descrição | Exemplo |
|----------------|-----------|---------|
| `GCP_HOST` | IP ou domínio do servidor GCP | `123.456.789.0` ou `meuservidor.com` |
| `GCP_USERNAME` | Usuário SSH do servidor | `ubuntu` ou `deploy` |
| `GCP_SSH_KEY` | Chave privada SSH (conteúdo completo) | `-----BEGIN RSA PRIVATE KEY-----...` |
| `GCP_SSH_PORT` | Porta SSH (opcional, padrão: 22) | `22` |
| `GCP_DEPLOY_PATH` | Caminho no servidor (opcional, padrão: `/var/www/orkestrai-ui`) | `/var/www/orkestrai-ui` |
| `NEXT_PUBLIC_API_BASE_URL` | URL base da API backend | `http://localhost:8001` ou `https://api.seudominio.com` |

#### 🟡 Opcionais (mas recomendados)

| Nome do Secret | Descrição | Exemplo |
|----------------|-----------|---------|
| `NEXT_PUBLIC_SITE_URL` | URL pública do frontend | `https://app.seudominio.com` |
| `GCP_REPO_URL` | URL do repositório (se privado) | `https://github.com/usuario/repo.git` |
| `NEXT_PUBLIC_OPENAI_API_KEY` | Chave da API OpenAI (se usar) | `sk-...` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Chave pública Stripe (teste) | `pk_test_...` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE` | Chave pública Stripe (produção) | `pk_live_...` |
| `STRIPE_SECRET_KEY` | Chave secreta Stripe (teste) | `sk_test_...` |
| `STRIPE_SECRET_KEY_LIVE` | Chave secreta Stripe (produção) | `sk_live_...` |

### Passo 3: Gerar Chave SSH (se necessário)

Se você ainda não tem uma chave SSH:

```bash
# No seu computador local
ssh-keygen -t rsa -b 4096 -C "github-actions-deploy" -f ~/.ssh/gcp_deploy_key

# Copiar a chave pública para o servidor
ssh-copy-id -i ~/.ssh/gcp_deploy_key.pub usuario@seu-servidor

# Copiar o conteúdo da chave privada para o secret GCP_SSH_KEY
cat ~/.ssh/gcp_deploy_key
```

**⚠️ Importante:** Copie o conteúdo completo da chave privada (incluindo `-----BEGIN` e `-----END`) para o secret `GCP_SSH_KEY`.

---

## 🖥️ Configuração no Servidor GCP

### Passo 1: Conectar ao Servidor

```bash
ssh usuario@seu-servidor-ip
```

### Passo 2: Instalar Docker (Manual - se o workflow não instalar automaticamente)

```bash
# Atualizar sistema
sudo apt-get update

# Instalar dependências
sudo apt-get install -y \
    apt-transport-https \
    ca-certificates \
    curl \
    gnupg \
    lsb-release

# Adicionar repositório oficial do Docker
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Instalar Docker
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Adicionar usuário ao grupo docker (para não precisar de sudo)
sudo usermod -aG docker $USER

# Iniciar e habilitar Docker
sudo systemctl start docker
sudo systemctl enable docker

# Verificar instalação
docker --version
docker compose version
```

**⚠️ Nota:** Após adicionar o usuário ao grupo docker, você precisa fazer logout e login novamente, ou executar:
```bash
newgrp docker
```

### Passo 3: Instalar Docker Compose Standalone (Opcional)

Se preferir usar `docker-compose` (com hífen) em vez de `docker compose`:

```bash
# Baixar última versão
DOCKER_COMPOSE_VERSION=$(curl -s https://api.github.com/repos/docker/compose/releases/latest | grep 'tag_name' | cut -d\" -f4)
sudo curl -L "https://github.com/docker/compose/releases/download/${DOCKER_COMPOSE_VERSION}/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose

# Tornar executável
sudo chmod +x /usr/local/bin/docker-compose

# Verificar
docker-compose --version
```

### Passo 4: Configurar Firewall (se necessário)

```bash
# Permitir porta 3000 (frontend)
sudo ufw allow 3000/tcp

# Permitir porta 22 (SSH)
sudo ufw allow 22/tcp

# Verificar status
sudo ufw status
```

### Passo 5: Criar Diretório de Deploy (Opcional)

O workflow criará automaticamente, mas você pode criar manualmente:

```bash
sudo mkdir -p /var/www/orkestrai-ui
sudo chown -R $USER:$USER /var/www/orkestrai-ui
```

---

## 🌍 Variáveis de Ambiente

### No GitHub Actions (Secrets)

As variáveis configuradas como secrets no GitHub serão usadas automaticamente pelo workflow durante o deploy.

### No Servidor (.env)

O workflow criará automaticamente um arquivo `.env` no diretório de deploy com base nos secrets do GitHub.

**Estrutura do arquivo `.env`:**

```env
# Variáveis de Build (NEXT_PUBLIC_* são embutidas no código durante o build)
NEXT_PUBLIC_API_BASE_URL=http://seu-backend:8001
NEXT_PUBLIC_SITE_URL=https://app.seudominio.com
NEXT_PUBLIC_OPENAI_API_KEY=sk-...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE=pk_live_...

# Variáveis de Runtime (não NEXT_PUBLIC_*)
NODE_ENV=production
STRIPE_SECRET_KEY=sk_test_...
STRIPE_SECRET_KEY_LIVE=sk_live_...
```

### Para Desenvolvimento Local (.env.local)

Crie um arquivo `.env.local` na raiz do projeto para desenvolvimento:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8001
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NODE_ENV=development
```

**⚠️ Importante:**
- Variáveis `NEXT_PUBLIC_*` são públicas e aparecem no código JavaScript do cliente
- Não coloque senhas ou tokens secretos em variáveis `NEXT_PUBLIC_*`
- Variáveis `NEXT_PUBLIC_*` são embutidas no código durante o build, então é necessário rebuild após alterá-las

---

## 🧪 Testando o Deploy

### Passo 1: Fazer Push para Main

```bash
git add .
git commit -m "feat: adicionar configuração Docker"
git push origin main
```

### Passo 2: Verificar Workflow no GitHub

1. Vá para **Actions** no repositório GitHub
2. Clique no workflow em execução
3. Verifique os logs de cada step

### Passo 3: Verificar no Servidor

```bash
# Conectar ao servidor
ssh usuario@seu-servidor

# Ir para o diretório de deploy
cd /var/www/orkestrai-ui

# Verificar containers
docker compose ps

# Ver logs
docker compose logs -f

# Verificar se a aplicação está respondendo
curl http://localhost:3000
```

### Passo 4: Acessar a Aplicação

- **Localmente no servidor:** `http://localhost:3000`
- **Externamente:** `http://seu-ip:3000` ou `https://seu-dominio.com` (se configurado)

---

## 🔍 Comandos Úteis no Servidor

### Gerenciar Containers

```bash
# Ver status
docker compose ps

# Ver logs
docker compose logs -f

# Parar containers
docker compose down

# Reiniciar containers
docker compose restart

# Rebuild e reiniciar
docker compose up -d --build

# Ver uso de recursos
docker stats
```

### Verificar Variáveis de Ambiente

```bash
# Ver arquivo .env
cat /var/www/orkestrai-ui/.env

# Ver variáveis do container
docker compose exec orkestrai-ui env
```

### Debugging

```bash
# Entrar no container
docker compose exec orkestrai-ui sh

# Ver logs detalhados
docker compose logs --tail=100 -f

# Verificar saúde do container
docker compose ps
```

---

## 🐛 Troubleshooting

### Problema: Workflow falha na instalação do Docker

**Solução:**
- Verifique se o usuário SSH tem permissões de sudo
- Execute manualmente os comandos de instalação do Docker no servidor
- Verifique os logs do workflow para mais detalhes

### Problema: Container não inicia

**Solução:**
```bash
# Ver logs detalhados
docker compose logs

# Verificar se a porta está em uso
sudo lsof -i :3000

# Verificar se o Docker está rodando
sudo systemctl status docker
```

### Problema: Build falha

**Solução:**
- Verifique se todas as variáveis `NEXT_PUBLIC_*` necessárias estão configuradas nos secrets do GitHub
- Verifique os logs do build no workflow
- Teste o build localmente primeiro: `docker compose build`

### Problema: Aplicação não conecta com a API

**Solução:**
- Verifique se `NEXT_PUBLIC_API_BASE_URL` está correto
- Verifique se a API está acessível do servidor: `curl http://sua-api:8001/health`
- Verifique firewall e regras de rede
- Rebuild o container após alterar variáveis: `docker compose up -d --build`

### Problema: Variável de ambiente não aparece

**Solução:**
- Variáveis `NEXT_PUBLIC_*` precisam de rebuild: `docker compose up -d --build`
- Verifique se a variável está no arquivo `.env` no servidor
- Verifique se a variável está configurada como secret no GitHub

### Problema: Permissão negada ao executar Docker

**Solução:**
```bash
# Adicionar usuário ao grupo docker
sudo usermod -aG docker $USER

# Fazer logout e login novamente, ou:
newgrp docker

# Verificar
groups
```

### Problema: Porta 3000 já está em uso

**Solução:**
```bash
# Ver o que está usando a porta
sudo lsof -i :3000

# Parar o processo ou alterar a porta no docker-compose.yml
```

---

## 📝 Checklist de Deploy

Antes de fazer o deploy, certifique-se de:

- [ ] Todos os secrets estão configurados no GitHub
- [ ] Docker está instalado no servidor (ou será instalado pelo workflow)
- [ ] Porta 3000 está liberada no firewall
- [ ] Chave SSH está configurada corretamente
- [ ] `NEXT_PUBLIC_API_BASE_URL` aponta para a URL correta da API
- [ ] Arquivo `next.config.js` tem `output: 'standalone'`
- [ ] Arquivos `Dockerfile`, `docker-compose.yml` e `.dockerignore` estão no repositório

---

## 🔄 Atualizar Deploy

Para atualizar a aplicação:

1. Faça push para a branch `main`
2. O workflow será executado automaticamente
3. O código será atualizado, o container será reconstruído e reiniciado

**Ou manualmente no servidor:**

```bash
cd /var/www/orkestrai-ui
git pull origin main
docker compose up -d --build
```

---

## 📚 Recursos Adicionais

- [Documentação do Docker](https://docs.docker.com/)
- [Documentação do Docker Compose](https://docs.docker.com/compose/)
- [Next.js Docker Deployment](https://nextjs.org/docs/deployment#docker-image)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)

---

## ✅ Conclusão

Após seguir este guia, você terá:

- ✅ Docker e Docker Compose instalados no servidor
- ✅ Deploy automático configurado via GitHub Actions
- ✅ Aplicação rodando em container Docker
- ✅ Variáveis de ambiente configuradas corretamente
- ✅ Sistema de deploy automatizado e confiável

**Próximos passos:**
- Configurar domínio e SSL (se necessário)
- Configurar proxy reverso (Nginx/Traefik) se necessário
- Configurar monitoramento e alertas
- Configurar backups

---

**Dúvidas?** Verifique a seção de Troubleshooting ou os logs do workflow no GitHub Actions.

