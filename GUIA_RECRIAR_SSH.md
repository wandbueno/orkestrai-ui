# 🔐 Guia Completo: Recriar Configuração SSH do Zero

Este guia vai te ajudar a recriar toda a configuração SSH do zero, resolvendo definitivamente os problemas de autenticação.

## 📋 Pré-requisitos

- Acesso SSH normal ao servidor (com senha ou outra chave)
- Acesso ao GitHub para atualizar Secrets
- Terminal no seu computador local

---

## 🚀 Método 1: Script Automatizado (Recomendado)

### Passo 1: Executar o script

```bash
cd /home/ignitor/projects/orkestrai/orkestrai-ui
chmod +x RECRIAR_SSH_COMPLETO.sh
./RECRIAR_SSH_COMPLETO.sh
```

O script vai:
1. ✅ Fazer backup da chave antiga (se existir)
2. ✅ Gerar nova chave SSH
3. ✅ Mostrar a chave pública
4. ✅ Te guiar para limpar chaves antigas no servidor
5. ✅ Adicionar a nova chave ao servidor
6. ✅ Testar a conexão
7. ✅ Mostrar a chave privada para o GitHub Secret

---

## 📝 Método 2: Passo a Passo Manual

### PASSO 1: Gerar Nova Chave SSH no Computador Local

```bash
# Navegar para o diretório .ssh
cd ~/.ssh

# Gerar nova chave SSH (ed25519 é mais seguro e rápido)
ssh-keygen -t ed25519 -C "github-actions-deploy" -f gcp_deploy_key

# Quando perguntar pela passphrase, pressione ENTER (deixe vazio)
```

**Resultado esperado:**
- `~/.ssh/gcp_deploy_key` (chave privada)
- `~/.ssh/gcp_deploy_key.pub` (chave pública)

### PASSO 2: Ver a Chave Pública Gerada

```bash
cat ~/.ssh/gcp_deploy_key.pub
```

**Copie a saída completa** - você vai precisar dela no próximo passo.

### PASSO 3: Limpar Chaves Antigas no Servidor

Conecte-se ao servidor usando sua conexão SSH normal:

```bash
ssh ignitor_online@136.111.4.62
```

No servidor, execute:

```bash
# Criar backup do authorized_keys (segurança)
cp ~/.ssh/authorized_keys ~/.ssh/authorized_keys.backup.$(date +%Y%m%d)

# Remover todas as chaves relacionadas a github-actions-deploy
grep -v "github-actions-deploy" ~/.ssh/authorized_keys > ~/.ssh/authorized_keys.tmp
mv ~/.ssh/authorized_keys.tmp ~/.ssh/authorized_keys

# Garantir permissões corretas
chmod 700 ~/.ssh
chmod 600 ~/.ssh/authorized_keys

# Verificar o resultado
cat ~/.ssh/authorized_keys
```

**Saia do servidor:**
```bash
exit
```

### PASSO 4: Adicionar Nova Chave Pública ao Servidor

**Opção A: Automático (recomendado)**

```bash
ssh-copy-id -i ~/.ssh/gcp_deploy_key.pub ignitor_online@136.111.4.62
```

**Opção B: Manual**

```bash
# No seu computador local, execute:
cat ~/.ssh/gcp_deploy_key.pub | ssh ignitor_online@136.111.4.62 "mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
```

### PASSO 5: Testar Conexão SSH com Nova Chave

```bash
ssh -i ~/.ssh/gcp_deploy_key ignitor_online@136.111.4.62 "whoami"
```

**Resultado esperado:** `ignitor_online`

Se funcionar, você verá `ignitor_online` sem pedir senha.

### PASSO 6: Obter Chave Privada para GitHub Secret

```bash
cat ~/.ssh/gcp_deploy_key
```

**Copie TUDO** que aparecer, incluindo:
- `-----BEGIN OPENSSH PRIVATE KEY-----`
- Todo o conteúdo no meio
- `-----END OPENSSH PRIVATE KEY-----`

### PASSO 7: Atualizar GitHub Secret

1. Acesse: https://github.com/EliasSantiago/orkestrai-ui/settings/secrets/actions

2. Encontre o secret `GCP_SSH_KEY`:
   - Se existir: clique em "Update"
   - Se não existir: clique em "New repository secret"

3. Cole a chave privada completa (do PASSO 6)

4. **IMPORTANTE:**
   - ✅ Copie EXATAMENTE como está
   - ✅ Inclua as linhas BEGIN e END
   - ✅ Não adicione espaços extras no início ou fim
   - ✅ Mantenha todas as quebras de linha

5. Clique em "Update secret" (ou "Add secret")

### PASSO 8: Testar o Deploy

Faça um commit qualquer no repositório para disparar o deploy:

```bash
cd /home/ignitor/projects/orkestrai/orkestrai-ui
git commit --allow-empty -m "test: trigger deploy after SSH reconfiguration"
git push origin main
```

Ou dispare manualmente no GitHub Actions.

---

## 🔍 Verificação Final

### Verificar Chave no Servidor

```bash
ssh ignitor_online@136.111.4.62 "cat ~/.ssh/authorized_keys | grep github-actions"
```

Deve mostrar a chave pública que você adicionou.

### Verificar Conexão Local

```bash
ssh -i ~/.ssh/gcp_deploy_key ignitor_online@136.111.4.62 "echo 'Conexão OK!'"
```

Deve funcionar sem pedir senha.

### Verificar no GitHub Actions

Após o deploy, verifique os logs do GitHub Actions. Não deve haver erros de autenticação SSH.

---

## ❌ Troubleshooting

### Erro: "Permission denied (publickey)"

**Causa:** Chave pública não está no servidor ou permissões incorretas.

**Solução:**
```bash
# Verificar se a chave está no servidor
ssh ignitor_online@136.111.4.62 "cat ~/.ssh/authorized_keys | grep github-actions"

# Se não aparecer nada, adicione novamente:
cat ~/.ssh/gcp_deploy_key.pub | ssh ignitor_online@136.111.4.62 "cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
```

### Erro: "attempted methods [none]"

**Causa:** GitHub Secret está vazio ou mal formatado.

**Solução:**
1. Verifique se o GitHub Secret `GCP_SSH_KEY` contém a chave privada completa
2. Certifique-se de que inclui BEGIN e END
3. Não deve ter espaços extras no início/fim

### Erro: "ssh: handshake failed"

**Causa:** Chave privada no GitHub Secret não corresponde à chave pública no servidor.

**Solução:**
1. Verifique se usou a mesma chave em ambos os lugares
2. Refaça o PASSO 4 (adicionar chave ao servidor) e PASSO 7 (GitHub Secret)

---

## 📚 Comandos Úteis

### Ver chave pública local
```bash
cat ~/.ssh/gcp_deploy_key.pub
```

### Ver chave privada local
```bash
cat ~/.ssh/gcp_deploy_key
```

### Extrair chave pública da privada
```bash
ssh-keygen -y -f ~/.ssh/gcp_deploy_key
```

### Verificar chaves no servidor
```bash
ssh ignitor_online@136.111.4.62 "cat ~/.ssh/authorized_keys"
```

### Testar conexão
```bash
ssh -i ~/.ssh/gcp_deploy_key ignitor_online@136.111.4.62 "whoami"
```

---

## ✅ Checklist Final

- [ ] Nova chave SSH gerada no computador local
- [ ] Chave pública adicionada ao servidor (`~/.ssh/authorized_keys`)
- [ ] Conexão SSH testada localmente e funcionando
- [ ] Chave privada copiada para GitHub Secret `GCP_SSH_KEY`
- [ ] Deploy testado no GitHub Actions

---

## 🎯 Resumo Rápido

```bash
# 1. Gerar chave
ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/gcp_deploy_key

# 2. Adicionar ao servidor
ssh-copy-id -i ~/.ssh/gcp_deploy_key.pub ignitor_online@136.111.4.62

# 3. Testar
ssh -i ~/.ssh/gcp_deploy_key ignitor_online@136.111.4.62 "whoami"

# 4. Copiar chave privada para GitHub Secret
cat ~/.ssh/gcp_deploy_key
```

---

**Pronto!** Após seguir este guia, sua configuração SSH estará completamente recriada e funcionando! 🚀
