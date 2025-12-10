#!/bin/bash
# Script para configurar SSH keys no servidor
# Execute este script NO SERVIDOR (não no seu computador local)

set -e

echo "🔑 Configurando SSH Keys no Servidor"
echo "====================================="
echo ""

SSH_DIR="$HOME/.ssh"
AUTH_KEYS="$SSH_DIR/authorized_keys"

# Criar diretório se não existir
mkdir -p "$SSH_DIR"
chmod 700 "$SSH_DIR"

# Criar authorized_keys se não existir
touch "$AUTH_KEYS"
chmod 600 "$AUTH_KEYS"

echo "📋 Chaves públicas encontradas:"
echo "================================"

KEYS_ADDED=0

# Verificar e adicionar cada chave pública
for pubkey in "$SSH_DIR"/*.pub; do
    if [ -f "$pubkey" ]; then
        KEY_NAME=$(basename "$pubkey")
        KEY_CONTENT=$(cat "$pubkey")
        
        echo "✅ Encontrada: $KEY_NAME"
        
        # Verificar se já está no authorized_keys (evitar duplicatas)
        if grep -qF "$KEY_CONTENT" "$AUTH_KEYS" 2>/dev/null; then
            echo "   ⚠️  Já existe em authorized_keys (pulando)"
        else
            # Adicionar ao authorized_keys
            echo "$KEY_CONTENT" >> "$AUTH_KEYS"
            echo "   ➕ Adicionada ao authorized_keys"
            KEYS_ADDED=$((KEYS_ADDED + 1))
        fi
    fi
done

if [ $KEYS_ADDED -eq 0 ]; then
    echo ""
    echo "⚠️  Nenhuma chave pública nova foi adicionada."
    echo "   Verifique se existem arquivos .pub em ~/.ssh/"
    echo ""
    echo "   Exemplo de chaves esperadas:"
    echo "   - ~/.ssh/gcp_deploy_key.pub"
    echo "   - ~/.ssh/github_deploy_key.pub"
    echo "   - ~/.ssh/orkestrai_ui_key.pub"
else
    echo ""
    echo "✅ $KEYS_ADDED chave(s) adicionada(s) com sucesso!"
fi

# Ajustar permissões finais
chmod 600 "$AUTH_KEYS"
chmod 700 "$SSH_DIR"

echo ""
echo "📋 Conteúdo atual do authorized_keys:"
echo "======================================"
cat "$AUTH_KEYS"
echo ""
echo "✅ Configuração concluída!"
