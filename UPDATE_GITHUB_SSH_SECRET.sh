#!/bin/bash
# Script para preparar a chave SSH privada para o GitHub Secret
# Execute este script no seu computador local

echo "🔑 Script para Preparar Chave SSH para GitHub Secret"
echo "===================================================="
echo ""

# Verificar se a chave privada existe
if [ ! -f ~/.ssh/gcp_deploy_key ]; then
    echo "❌ Erro: Chave privada não encontrada em ~/.ssh/gcp_deploy_key"
    exit 1
fi

# Verificar se a chave funciona
echo "🧪 Testando conexão SSH com a chave local..."
if ssh -i ~/.ssh/gcp_deploy_key -o ConnectTimeout=5 -o StrictHostKeyChecking=no ignitor_online@136.111.4.62 "whoami" > /dev/null 2>&1; then
    echo "✅ Conexão SSH funcionando corretamente!"
    echo ""
else
    echo "⚠️  Aviso: Não foi possível testar a conexão SSH"
    echo "   (Isso pode ser normal se o servidor estiver inacessível)"
    echo ""
fi

# Extrair chave pública para comparação
PUBLIC_KEY=$(ssh-keygen -y -f ~/.ssh/gcp_deploy_key 2>/dev/null)
if [ -z "$PUBLIC_KEY" ]; then
    echo "❌ Erro ao extrair chave pública"
    exit 1
fi

echo "📋 Chave pública correspondente:"
echo "   ${PUBLIC_KEY:0:50}..."
echo ""

# Ler chave privada completa
PRIVATE_KEY=$(cat ~/.ssh/gcp_deploy_key)

# Verificar formato da chave
if [[ "$PRIVATE_KEY" == *"BEGIN"*"PRIVATE KEY"* ]]; then
    echo "✅ Formato da chave privada: OK"
else
    echo "⚠️  Aviso: Formato da chave pode estar incorreto"
fi

echo ""
echo "📝 INSTRUÇÕES PARA ATUALIZAR O GITHUB SECRET:"
echo "=============================================="
echo ""
echo "1. Acesse: https://github.com/EliasSantiago/orkestrai-ui/settings/secrets/actions"
echo ""
echo "2. Encontre o secret chamado 'GCP_SSH_KEY'"
echo ""
echo "3. Clique em 'Update' (ou crie se não existir)"
echo ""
echo "4. Cole o conteúdo completo da chave privada abaixo:"
echo ""
echo "--- INÍCIO DA CHAVE PRIVADA ---"
cat ~/.ssh/gcp_deploy_key
echo "--- FIM DA CHAVE PRIVADA ---"
echo ""
echo "⚠️  IMPORTANTE:"
echo "   - Copie TODA a chave, incluindo as linhas 'BEGIN' e 'END'"
echo "   - Não adicione espaços extras no início ou fim"
echo "   - Mantenha todas as quebras de linha"
echo ""
echo "5. Clique em 'Update secret'"
echo ""
echo "6. Execute um novo deploy para testar"
echo ""
