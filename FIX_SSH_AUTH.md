# 🔧 Como Resolver o Erro de Autenticação SSH

## ❌ Erro Atual
```
ssh: unable to authenticate, attempted methods [none publickey], no supported methods remain
```

## 🔍 Diagnóstico

Este erro significa que:
1. A chave privada está sendo enviada corretamente pelo GitHub Actions
2. **MAS** a chave pública correspondente **NÃO está** no arquivo `~/.ssh/authorized_keys` do servidor

## ✅ Solução Passo a Passo

### Passo 1: Verificar se a chave pública está no servidor

Conecte-se ao servidor manualmente:
```bash
ssh ignitor_online@136.111.4.62
```

Depois, execute:
```bash
cat ~/.ssh/authorized_keys | grep -i "github-actions\|deploy\|gcp"
```

**Se não aparecer nada**, a chave pública não está no servidor.

### Passo 2: Obter a chave pública da chave privada

No seu computador local, execute:
```bash
# Se você tem a chave privada localmente
ssh-keygen -y -f ~/.ssh/gcp_deploy_key > /tmp/public_key.txt
cat /tmp/public_key.txt
```

**OU** se você não tem a chave localmente, você precisa gerar uma nova chave SSH.

### Passo 3: Gerar Nova Chave SSH (se necessário)

```bash
# No seu computador local
cd ~/.ssh
ssh-keygen -t ed25519 -C "github-actions-deploy" -f gcp_deploy_key

# Quando perguntar pela passphrase, pressione ENTER (deixe vazio)
```

Isso criará:
- `~/.ssh/gcp_deploy_key` - Chave PRIVADA (vai para GitHub Secret)
- `~/.ssh/gcp_deploy_key.pub` - Chave PÚBLICA (vai para o servidor)

### Passo 4: Adicionar Chave Pública ao Servidor

**Opção A: Usando ssh-copy-id (mais fácil)**
```bash
ssh-copy-id -i ~/.ssh/gcp_deploy_key.pub ignitor_online@136.111.4.62
```

**Opção B: Manualmente**
```bash
# 1. Copie o conteúdo da chave pública
cat ~/.ssh/gcp_deploy_key.pub

# 2. Conecte-se ao servidor
ssh ignitor_online@136.111.4.62

# 3. No servidor, execute:
mkdir -p ~/.ssh
chmod 700 ~/.ssh
echo "COLE_AQUI_A_CHAVE_PUBLICA_COMPLETA" >> ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

### Passo 5: Atualizar GitHub Secret

1. Copie o conteúdo completo da chave **PRIVADA**:
```bash
cat ~/.ssh/gcp_deploy_key
```

2. Vá para GitHub → Settings → Secrets and variables → Actions
3. Edite o secret `GCP_SSH_KEY`
4. Cole o conteúdo completo da chave privada (incluindo `-----BEGIN` e `-----END`)
5. Salve

### Passo 6: Verificar Permissões no Servidor

No servidor, execute:
```bash
ls -la ~/.ssh/
# Deve mostrar:
# drwx------  .ssh
# -rw-------  authorized_keys

# Se as permissões estiverem erradas, corrija:
chmod 700 ~/.ssh
chmod 600 ~/.ssh/authorized_keys
```

### Passo 7: Testar Conexão Localmente

No seu computador local:
```bash
ssh -i ~/.ssh/gcp_deploy_key ignitor_online@136.111.4.62 "whoami"
```

**Se funcionar**, o problema está resolvido!

## 🚨 Checklist Final

- [ ] Chave pública está em `~/.ssh/authorized_keys` no servidor
- [ ] Permissões do `.ssh` são `700`
- [ ] Permissões do `authorized_keys` são `600`
- [ ] Chave privada está no GitHub Secret `GCP_SSH_KEY`
- [ ] Teste local funciona: `ssh -i ~/.ssh/gcp_deploy_key ignitor_online@136.111.4.62 "whoami"`

## 📝 Comandos Rápidos para o Servidor

Execute estes comandos no servidor para verificar:

```bash
# Verificar se diretório .ssh existe e tem permissões corretas
ls -ld ~/.ssh

# Verificar se authorized_keys existe e tem permissões corretas
ls -l ~/.ssh/authorized_keys

# Ver todas as chaves autorizadas
cat ~/.ssh/authorized_keys

# Verificar logs SSH (últimas tentativas de conexão)
sudo tail -20 /var/log/auth.log | grep ssh
```

## 🔄 Se Nada Funcionar

1. Gere uma nova chave SSH
2. Adicione a chave pública ao servidor
3. Atualize o GitHub Secret com a nova chave privada
4. Teste localmente antes de fazer deploy
