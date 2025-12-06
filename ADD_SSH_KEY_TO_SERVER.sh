#!/bin/bash
# Script para adicionar chave SSH pública ao servidor
# Execute este script no seu computador local

echo "🔑 Script para Adicionar Chave SSH ao Servidor"
echo "=============================================="
echo ""

# Verificar se a chave privada existe
if [ ! -f ~/.ssh/gcp_deploy_key ]; then
    echo "❌ Erro: Chave privada não encontrada em ~/.ssh/gcp_deploy_key"
    echo ""
    echo "Para gerar uma nova chave SSH, execute:"
    echo "  ssh-keygen -t ed25519 -C 'github-actions-deploy' -f ~/.ssh/gcp_deploy_key"
    exit 1
fi

# Extrair chave pública
echo "📋 Extraindo chave pública da chave privada..."
PUBLIC_KEY=$(ssh-keygen -y -f ~/.ssh/gcp_deploy_key)

if [ -z "$PUBLIC_KEY" ]; then
    echo "❌ Erro ao extrair chave pública"
    exit 1
fi

echo "✅ Chave pública extraída com sucesso!"
echo ""
echo "🔑 CHAVE PÚBLICA:"
echo "---"
echo "$PUBLIC_KEY"
echo "---"
echo ""

# Tentar adicionar automaticamente usando ssh-copy-id
echo "🔄 Tentando adicionar chave ao servidor automaticamente..."
echo ""

if ssh-copy-id -i ~/.ssh/gcp_deploy_key.pub ignitor_online@136.111.4.62 2>/dev/null; then
    echo "✅ Chave adicionada automaticamente ao servidor!"
    echo ""
    echo "🧪 Testando conexão..."
    if ssh -i ~/.ssh/gcp_deploy_key ignitor_online@136.111.4.62 "whoami" 2>/dev/null; then
        echo "✅ Conexão SSH funcionando corretamente!"
        exit 0
    else
        echo "⚠️  Chave adicionada, mas teste de conexão falhou"
        echo "   Verifique manualmente no servidor"
    fi
else
    echo "⚠️  Não foi possível adicionar automaticamente"
    echo ""
    echo "📝 INSTRUÇÕES MANUAIS:"
    echo "======================"
    echo ""
    echo "1. Conecte-se ao servidor:"
    echo "   ssh ignitor_online@136.111.4.62"
    echo ""
    echo "2. No servidor, execute os seguintes comandos:"
    echo "   mkdir -p ~/.ssh"
    echo "   chmod 700 ~/.ssh"
    echo "   echo '$PUBLIC_KEY' >> ~/.ssh/authorized_keys"
    echo "   chmod 600 ~/.ssh/authorized_keys"
    echo ""
    echo "3. Verifique se foi adicionado:"
    echo "   cat ~/.ssh/authorized_keys | grep github-actions"
    echo ""
    echo "4. Teste a conexão (no seu computador local):"
    echo "   ssh -i ~/.ssh/gcp_deploy_key ignitor_online@136.111.4.62 'whoami'"
    echo ""
fi
