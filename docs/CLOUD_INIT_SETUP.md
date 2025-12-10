# ☁️ Configuração Cloud-init para GCP

Este guia explica como configurar automaticamente as chaves SSH usando Cloud-init no Google Cloud Platform.

## 🎯 O Que é Cloud-init?

Cloud-init é um sistema de inicialização que permite configurar instâncias automaticamente quando são criadas ou reiniciadas. No GCP, isso é feito através de **metadata** da instância.

## ✅ Vantagens

- ✅ **Automático**: Configura SSH automaticamente em cada boot
- ✅ **Persistente**: Funciona mesmo após reiniciar o servidor
- ✅ **Sem intervenção manual**: Não precisa fazer nada após configurar
- ✅ **Idempotente**: Pode ser executado múltiplas vezes sem problemas

## 🚀 Como Aplicar

### Opção 1: Via Script (Recomendado)

```bash
# No seu computador local
cd /home/ignitor/projects/orkestrai/orkestrai-ui
chmod +x scripts/apply-cloud-init.sh
./scripts/apply-cloud-init.sh
```

O script vai pedir:
- Nome da instância GCP
- Zona (ex: `us-central1-a`)
- Projeto GCP

### Opção 2: Via gcloud CLI Manualmente

```bash
# Aplicar cloud-init.yaml na instância
gcloud compute instances add-metadata INSTANCE_NAME \
    --zone=ZONE \
    --metadata-from-file user-data=cloud-init.yaml

# Reiniciar instância para aplicar
gcloud compute instances reset INSTANCE_NAME --zone=ZONE
```

### Opção 3: Via Console Web do GCP

1. Acesse: https://console.cloud.google.com/compute/instances
2. Clique na sua instância
3. Clique em **"EDIT"** (Editar)
4. Role até **"Metadata"**
5. Clique em **"Add item"**
6. Key: `user-data`
7. Value: Cole o conteúdo completo do arquivo `cloud-init.yaml`
8. Salve e reinicie a instância

## 🔍 Como Funciona

### 1. Cloud-init Executa no Boot

Quando a instância inicia, o Cloud-init:
1. Lê o arquivo `cloud-init.yaml`
2. Executa os comandos em `runcmd`
3. Cria o script `/usr/local/bin/setup-ssh-keys.sh`
4. Adiciona chaves públicas ao `authorized_keys`

### 2. Script de Setup Automático

O script `/usr/local/bin/setup-ssh-keys.sh`:
- Procura por arquivos `.pub` em `~/.ssh/`
- Adiciona cada chave pública ao `authorized_keys`
- Ajusta permissões corretamente
- Evita duplicatas

### 3. Systemd Service (Fallback)

Um serviço systemd é criado para garantir que o setup seja executado mesmo se o Cloud-init falhar:
- Serviço: `setup-ssh.service`
- Executa em cada boot
- Garante que SSH está sempre configurado

## 📋 Pré-requisitos

### No Servidor

As chaves públicas devem estar no diretório `~/.ssh/`:
```bash
~/.ssh/
├── gcp_deploy_key.pub
├── github_deploy_key.pub
└── orkestrai_ui_key.pub
```

### Como Adicionar Chaves Públicas ao Servidor

**Opção A: Via SCP (do seu computador local)**
```bash
scp ~/.ssh/gcp_deploy_key.pub ignitor@IP_DO_SERVIDOR:~/.ssh/
```

**Opção B: Via GitHub Actions (automático)**
O workflow pode copiar as chaves públicas automaticamente.

**Opção C: Manualmente**
```bash
# No servidor
cat > ~/.ssh/gcp_deploy_key.pub << 'EOF'
ssh-ed25519 AAAAC3... github-actions-deploy
EOF
```

## 🧪 Verificar Configuração

### No Servidor

```bash
# Verificar se script foi criado
ls -la /usr/local/bin/setup-ssh-keys.sh

# Verificar se serviço está ativo
systemctl status setup-ssh.service

# Verificar authorized_keys
cat ~/.ssh/authorized_keys

# Verificar logs
cat /var/log/setup-ssh.log
cat /var/log/cloud-init-ssh.log
```

### Testar Manualmente

```bash
# No servidor, executar script manualmente
sudo /usr/local/bin/setup-ssh-keys.sh

# Verificar resultado
cat ~/.ssh/authorized_keys
```

## 🔄 Atualizar Configuração

Se você modificar o `cloud-init.yaml`:

1. Aplicar novamente:
```bash
./scripts/apply-cloud-init.sh
```

2. Reiniciar instância:
```bash
gcloud compute instances reset INSTANCE_NAME --zone=ZONE
```

Ou executar script manualmente:
```bash
sudo /usr/local/bin/setup-ssh-keys.sh
```

## 🛠️ Troubleshooting

### Cloud-init não executou

```bash
# Verificar logs do Cloud-init
sudo cat /var/log/cloud-init.log
sudo cat /var/log/cloud-init-output.log

# Verificar metadata da instância
curl -H "Metadata-Flavor: Google" http://169.254.169.254/computeMetadata/v1/instance/attributes/user-data
```

### Script não foi criado

```bash
# Criar manualmente
sudo nano /usr/local/bin/setup-ssh-keys.sh
# (copiar conteúdo do cloud-init.yaml, seção write_files)
sudo chmod +x /usr/local/bin/setup-ssh-keys.sh
sudo /usr/local/bin/setup-ssh-keys.sh
```

### Chaves não estão sendo adicionadas

1. Verificar se chaves públicas existem:
```bash
ls -la ~/.ssh/*.pub
```

2. Verificar permissões:
```bash
ls -la ~/.ssh/
# Deve ser: drwx------ (700)
```

3. Executar script manualmente:
```bash
sudo /usr/local/bin/setup-ssh-keys.sh
```

## 📝 Notas Importantes

- ⚠️ Cloud-init só executa na **primeira inicialização** ou após **reset** da instância
- ✅ O script `/usr/local/bin/setup-ssh-keys.sh` pode ser executado manualmente a qualquer momento
- ✅ O serviço systemd garante que SSH seja configurado em cada boot
- ✅ Chaves públicas devem estar no servidor antes do Cloud-init executar

## 🔐 Segurança

- ✅ Chaves públicas são seguras para armazenar no servidor
- ✅ Apenas chaves privadas devem estar em secrets (GitHub)
- ✅ Permissões corretas são aplicadas automaticamente (700 para `.ssh`, 600 para `authorized_keys`)

## 🎉 Resultado Final

Após configurar, você terá:

1. ✅ SSH configurado automaticamente em cada boot
2. ✅ Script de setup que pode ser executado manualmente
3. ✅ Serviço systemd como fallback
4. ✅ Logs para troubleshooting

**Não precisa mais configurar SSH manualmente após reiniciar o servidor!** 🚀
