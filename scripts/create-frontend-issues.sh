#!/usr/bin/env bash
#
# Script para criar as issues do frontend no GitHub via gh CLI.
#
# Requisitos:
#   - gh CLI instalado (https://cli.github.com/)
#   - gh auth login (autenticado)
#
# O script cria as labels automaticamente se não existirem.
#
# Uso: ./scripts/create-frontend-issues.sh
#      ou: bash scripts/create-frontend-issues.sh
#

set -e

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

if ! command -v gh &> /dev/null; then
  echo "Erro: GitHub CLI (gh) não encontrado. Instale em https://cli.github.com/"
  exit 1
fi

if ! gh auth status &> /dev/null; then
  echo "Erro: gh não está autenticado. Execute: gh auth login"
  exit 1
fi

# Criar labels se não existirem (ignora erro se já existir)
echo "Criando labels (se necessário)..."
gh label create "frontend" --color "0E8A16" --description "Tarefas do frontend" 2>/dev/null || true
gh label create "bug" --color "D73A4A" --description "Correções de comportamento incorreto" 2>/dev/null || true
gh label create "enhancement" --color "A2EEEF" --description "Melhorias e novas funcionalidades" 2>/dev/null || true
gh label create "good first issue" --color "7057FF" --description "Tarefas simples para iniciantes" 2>/dev/null || true
gh label create "help wanted" --color "008672" --description "Contribuição externa bem-vinda" 2>/dev/null || true
gh label create "priority: high" --color "B60205" --description "Prioridade alta" 2>/dev/null || true
gh label create "priority: medium" --color "FBCA04" --description "Prioridade média" 2>/dev/null || true
gh label create "priority: low" --color "0E8A16" --description "Prioridade baixa" 2>/dev/null || true
echo ""

echo "Criando issues do frontend..."
echo ""

# Issue 1: Remover console.log/debug/warn de produção
gh issue create \
  --title "[Frontend] Remover console.log/debug/warn de produção" \
  --body "## Descrição
Remover ou envolver em \`process.env.NODE_ENV === 'development'\` todos os console.log/debug/warn listados abaixo.

## Arquivos afetados
- \`components/auth/AuthUI.tsx\` (linhas 22-28)
- \`app/signin/page.tsx\` (linhas 33, 38)
- \`components/auth-ui/OauthSignIn.tsx\` (linhas 36-37, 42)
- \`components/dashboard/settings/SettingsContent.tsx\` (linha 381)
- \`components/auth/ClearAuthData.tsx\` (linha 51)
- \`components/sidebar/components/Links.tsx\` (linhas 478, 587)
- \`components/auth/TokenSync.tsx\` (linha 56)
- \`components/dashboard/ai-chat/ConnectAppsModal.tsx\` (linhas 162, 173)
- \`components/dashboard/agents/IconPicker.tsx\` (linha 268)
- \`contexts/ModelContext.tsx\` (linhas 82, 131)

## Critérios de aceite
- [ ] Nenhum console.log/debug em produção
- [ ] console.warn apenas para erros relevantes e condicionado" \
  --label "frontend,bug,good first issue,priority: high"

echo "Issue 1 criada."
echo ""

# Issue 2: Traduzir mensagens de erro para português
gh issue create \
  --title "[Frontend] Traduzir mensagens de erro para português" \
  --body "## Descrição
Traduzir para português as mensagens de erro exibidas ao usuário.

## Arquivos afetados
- \`utils/auth-helpers/server.ts\` (linhas 145, 169, 175, 177, 184, 188, 192, 202)
- \`lib/apiClient.ts\` (linha 146)

## Mensagens a traduzir
- \"Sign in failed.\" → \"Falha ao entrar.\"
- \"An unexpected error occurred\" → \"Ocorreu um erro inesperado.\"
- Demais mensagens em inglês nas áreas de auth e API.

## Critérios de aceite
- [ ] Todas as mensagens exibidas ao usuário em português" \
  --label "frontend,enhancement,good first issue,priority: high"

echo "Issue 2 criada."
echo ""

# Issue 3: Condicionar cards Pacientes e Atendimentos ao vertical saude
gh issue create \
  --title "[Frontend] Condicionar cards Pacientes e Atendimentos ao vertical saude" \
  --body "## Descrição
Os cards \"Total de Pacientes\" e \"Atendimentos Hoje\" devem aparecer apenas quando \`orgData.vertical === 'saude'\`. Para outras verticais, ocultar ou substituir por cards genéricos.

## Arquivo afetado
- \`app/dashboard/page.tsx\` (linhas 215-249)

## Critérios de aceite
- [ ] Cards exibidos condicionalmente conforme vertical
- [ ] Grid responsivo quando 2 cards forem ocultos" \
  --label "frontend,enhancement,priority: high"

echo "Issue 3 criada."
echo ""

# Issue 4: Texto do dashboard variar por vertical
gh issue create \
  --title "[Frontend] Texto do dashboard variar por vertical" \
  --body "## Descrição
O texto fixo \"Central de comando da sua rede hospitalar.\" deve variar conforme o vertical da organização (ex.: \"Central de comando da sua rede.\" para não-saúde).

## Arquivo afetado
- \`app/dashboard/page.tsx\` (linha 164)

## Critérios de aceite
- [ ] Texto adequado a cada vertical configurada" \
  --label "frontend,enhancement,priority: medium"

echo "Issue 4 criada."
echo ""

# Issue 5: Condicionar rotas Pacientes e Agenda ao vertical saude
gh issue create \
  --title "[Frontend] Condicionar rotas Pacientes e Agenda ao vertical saude" \
  --body "## Descrição
Os itens \"Pacientes\" e \"Agenda\" no sidebar devem aparecer apenas para organizações com \`vertical === 'saude'\`.

## Arquivos afetados
- \`components/routes.tsx\` (linhas 106-121)
- Layout/sidebar que usa \`dashboardRoutes\`

## Critérios de aceite
- [ ] Rotas filtradas por vertical da organização
- [ ] Sidebar sem itens quebrados" \
  --label "frontend,enhancement,priority: medium"

echo "Issue 5 criada."
echo ""

# Issue 6: Padronizar toast.error em falhas de API
gh issue create \
  --title "[Frontend] Padronizar toast.error em falhas de API" \
  --body "## Descrição
Blocos \`catch\` sem feedback ao usuário devem exibir \`toast.error\` com mensagem amigável em português.

## Arquivos afetados
- \`components/admin/UserManagement.tsx\`
- \`components/healthcare/ScheduleManagement.tsx\`
- \`components/healthcare/PatientManagement.tsx\`
- \`components/dashboard/settings/SettingsContent.tsx\` (linhas 337, 394-395)
- \`app/dashboard/page.tsx\` (linha 51)

## Critérios de aceite
- [ ] Toda falha de API relevante exibe toast
- [ ] Mensagens em português" \
  --label "frontend,bug,help wanted,priority: high"

echo "Issue 6 criada."
echo ""

# Issue 7: Implementar ou melhorar placeholder dos agentes Loop, Parallel e Custom
gh issue create \
  --title "[Frontend] Implementar ou melhorar placeholder dos agentes Loop, Parallel e Custom" \
  --body "## Descrição
LoopAgent, ParallelAgent e CustomAgent exibem \"Em desenvolvimento\". Implementar os componentes ou exibir mensagem mais clara (ex.: \"Em breve - contribua no GitHub\").

## Arquivo afetado
- \`app/agents/[id]/page.tsx\` (linhas 86, 101, 116)

## Critérios de aceite
- [ ] UX consistente
- [ ] Mensagem clara caso não implementado" \
  --label "frontend,enhancement,priority: low"

echo "Issue 7 criada."
echo ""

echo "Concluído! 7 issues criadas."
