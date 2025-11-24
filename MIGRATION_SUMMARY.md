# Resumo da Migração: Supabase → Backend API

## ✅ Mudanças Implementadas

### 1. Cliente API (`lib/apiClient.ts`)
- Criado cliente HTTP para comunicação com o backend
- Suporta GET, POST, PUT, DELETE
- Gerencia tokens JWT automaticamente
- Tratamento de erros padronizado

### 2. Sistema de Autenticação (`lib/auth.ts`)
- Funções para login, registro, logout
- Gerenciamento de tokens JWT
- Verificação de autenticação

### 3. Queries de Autenticação (`utils/auth/queries.ts`)
- `getUser()` - Obtém usuário atual do backend
- `getUserDetails()` - Obtém detalhes do usuário
- Usa cookies para armazenar token no servidor

### 4. Helpers de Autenticação Atualizados (`utils/auth-helpers/server.ts`)
- `signInWithPassword()` - Agora usa `/api/auth/login`
- `signUp()` - Agora usa `/api/auth/register`
- `SignOut()` - Remove token do cookie
- Tokens armazenados em cookies HttpOnly

### 5. Componente de Chat Atualizado (`components/dashboard/ai-chat/index.tsx`)
- Usa `POST /api/agents/chat` ao invés de `/api/chatAPI`
- Suporta `session_id` para continuidade de conversas
- Suporta `agent_id` e `model` como parâmetros opcionais
- Carrega agentes automaticamente

### 6. Middleware Atualizado (`middleware.ts`)
- Verifica token JWT em cookies
- Redireciona para login se não autenticado
- Redireciona para dashboard se já autenticado

### 7. Páginas Atualizadas
- `app/dashboard/ai-chat/page.tsx`
- `app/dashboard/main/page.tsx`
- `app/dashboard/settings/page.tsx`
- `app/dashboard/page.tsx`
- `app/page.tsx`

Todas agora usam `getUser()` e `getUserDetails()` do novo sistema.

### 8. Formulário de Registro (`components/auth-ui/Signup.tsx`)
- Adicionado campo `name` (obrigatório)
- Adicionado campo `passwordConfirm` para confirmação

## 🔧 Configuração Necessária

### Variáveis de Ambiente (`.env.local`)

```env
# Backend API URL
NEXT_PUBLIC_API_BASE_URL=http://localhost:8001

# Site URL
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## 📝 Endpoints do Backend Utilizados

### Autenticação
- `POST /api/auth/register` - Registro de usuário
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Obter usuário atual

### Chat
- `POST /api/agents/chat` - Chat com agente
  - Body: `{ message, agent_id?, session_id?, model? }`
  - Response: `{ response, agent_id, agent_name, session_id?, model_used? }`

### Agentes
- `GET /api/agents` - Listar agentes do usuário

## ⚠️ Observações Importantes

1. **Tokens JWT**: 
   - Armazenados em cookies HttpOnly no servidor
   - Armazenados em localStorage no cliente (para uso em componentes client-side)

2. **Sessões de Chat**:
   - Se `session_id` não for fornecido, o backend cria uma nova sessão
   - O `session_id` retornado deve ser usado para continuidade da conversa

3. **Agentes**:
   - O componente de chat carrega automaticamente o primeiro agente do usuário
   - Se não houver agentes, o backend usa um agente padrão (ID 1)

4. **Modelos**:
   - O usuário pode escolher o modelo no chat
   - Se não especificado, usa o modelo padrão do agente

## 🚀 Próximos Passos

1. Criar arquivo `.env.local` com `NEXT_PUBLIC_API_BASE_URL`
2. Testar login/registro
3. Testar chat com agentes
4. Remover dependências do Supabase (quando não forem mais necessárias)
5. Atualizar outros componentes que ainda usam Supabase

## 🔄 Compatibilidade

- O código ainda mantém algumas referências ao Supabase para não quebrar funcionalidades existentes
- A migração pode ser feita gradualmente
- Componentes que não foram migrados ainda funcionarão com Supabase

