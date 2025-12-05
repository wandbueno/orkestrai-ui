## Objetivo

Migrar o frontend `orkestrai-ui` de uma arquitetura baseada em **Supabase (auth + dados)** e chamadas diretas à **OpenAI** para usar o backend existente **`orkestrai-api`** como fonte principal de:

- **Autenticação e gestão de usuários**  
- **Chat com agentes de IA e histórico de conversas**

Sem modificar o código do backend neste momento — apenas **configurando variáveis de ambiente do frontend** e **ajustando chamadas do front**.

---

## Variáveis de ambiente do frontend (`.env.local`)

Arquivo sugerido: `.env.local` na raiz de `orkestrai-ui`.

### 1. Variáveis já usadas hoje

Manter enquanto Supabase ainda estiver em uso (para evitar quebrar telas existentes):

- **`NEXT_PUBLIC_SUPABASE_URL`**  
  - URL do projeto Supabase atual.
- **`NEXT_PUBLIC_SUPABASE_ANON_KEY`**  
  - Chave pública (anon) do Supabase.
- **`SUPABASE_SERVICE_ROLE_KEY`**  
  - Chave de service role, usada em rotinas de Stripe/Supabase no backend do front.
- **`NEXT_PUBLIC_OPENAI_API_KEY`**  
  - Chave pública usada nas integrações diretas com a OpenAI no frontend (chat/essay).
- **`NEXT_PUBLIC_SITE_URL`**  
  - URL pública do frontend.  
  - Ex.: `http://localhost:3000` em desenvolvimento.
- **`NEXT_PUBLIC_VERCEL_URL`**  
  - Definida automaticamente pelo Vercel (fallback para `NEXT_PUBLIC_SITE_URL`).
- **Stripe (se já estiver em uso)**  
  - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`  
  - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE`  
  - `STRIPE_SECRET_KEY`  
  - `STRIPE_SECRET_KEY_LIVE`

### 2. Nova variável para integrar com o backend

Adicionar uma variável pública para apontar para o backend `orkestrai-api`:

- **`NEXT_PUBLIC_API_BASE_URL`**  
  - Exemplo (dev): `http://localhost:8001`  
  - Exemplo (prod): `https://minha-api.orkestrai.com`

Essa URL será usada por um client HTTP no frontend para chamar:

- `POST {NEXT_PUBLIC_API_BASE_URL}/api/auth/register`  
- `POST {NEXT_PUBLIC_API_BASE_URL}/api/auth/login`  
- `GET  {NEXT_PUBLIC_API_BASE_URL}/api/auth/me`  
- `POST {NEXT_PUBLIC_API_BASE_URL}/api/agents/chat`  
- `GET/POST {NEXT_PUBLIC_API_BASE_URL}/api/conversations/...`

### 3. Variáveis que podem ser removidas depois

Após a migração completa do Supabase para o backend:

- Remover o uso de:
  - `NEXT_PUBLIC_SUPABASE_URL`  
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`  
  - `SUPABASE_SERVICE_ROLE_KEY`
- Remover utilitários e hooks que dependem de Supabase (`utils/supabase/*`, `supabase-provider`, etc.).

---

## Fases da migração (sem alterar o backend)

### Fase 0 – Preparar ambiente

- **Frontend**
  - [ ] Criar/atualizar `.env.local` com:
    - `NEXT_PUBLIC_SITE_URL`
    - `NEXT_PUBLIC_API_BASE_URL`
    - Chaves Supabase existentes
    - Chaves Stripe e `NEXT_PUBLIC_OPENAI_API_KEY` (enquanto ainda forem usadas)
- **Backend**
  - [ ] Garantir que o `orkestrai-api` esteja rodando com `.env` já configurado (usaremos como está, sem alterações de código).
  - [ ] Verificar acesso a:
    - `GET http://localhost:8001/health`
    - `GET http://localhost:8001/docs`

### Fase 1 – Client HTTP no frontend

Criar uma camada simples de comunicação com o backend:

- **Token de autenticação**
  - [ ] Definir onde o token JWT retornado por `/api/auth/login` será armazenado  
    - Opções: `localStorage`, `sessionStorage` ou cookie (idealmente HttpOnly via rota do próprio Next).
- **Client de API**
  - [ ] Criar um módulo (ex.: `lib/apiClient.ts`) que:
    - Lê `NEXT_PUBLIC_API_BASE_URL` do `process.env`.
    - Adiciona `Authorization: Bearer <token>` automaticamente quando o usuário estiver logado.
    - Expõe helpers como:
      - `api.post('/api/auth/login', body)`
      - `api.get('/api/auth/me')`
      - `api.post('/api/agents/chat', body)`

### Fase 2 – Autenticação: Supabase → `orkestrai-api`

Sem mudar o backend, apenas trocando o “provedor” de auth do frontend.

- **Registro**
  - [ ] Adaptar o formulário de registro para enviar:
    - `POST {NEXT_PUBLIC_API_BASE_URL}/api/auth/register`  
      Body: `{ name, email, password, password_confirm }`
- **Login**
  - [ ] Adaptar o formulário de login para:
    - `POST {NEXT_PUBLIC_API_BASE_URL}/api/auth/login`  
      Body: `{ email, password }`
      - Salvar `access_token` retornado.
  - [ ] Atualizar lógica de “usuário logado” para:
    - Chamar `GET {NEXT_PUBLIC_API_BASE_URL}/api/auth/me` com `Authorization: Bearer <token>`.
    - Repassar os dados de usuário para os componentes da dashboard.
- **Proteção de rotas**
  - [ ] Substituir checagens baseadas em `supabase.auth` por:
    - Verificação do token JWT
    - Opcional: chamada rápida a `/api/auth/me` no layout da dashboard.

### Fase 3 – Chat AI: OpenAI direto → `orkestrai-api`

Atualmente o frontend chama a OpenAI diretamente (via `utils/streams/chatStream.ts` e rotas em `app/api/chatAPI`). A meta é delegar isso ao backend:

- **Escolha do endpoint de chat**
  - Usar o endpoint já disponível no backend:
    - `POST {NEXT_PUBLIC_API_BASE_URL}/api/agents/chat`
      - Body esperado (simplificado):  
        `{ "message": string, "agent_id"?: string, "session_id"?: string, "model"?: string }`
- **Ajustes no frontend**
  - [ ] No componente de chat da dashboard, substituir a chamada à rota Next (`/api/chatAPI`) por:
    - Chamada direta a `{NEXT_PUBLIC_API_BASE_URL}/api/agents/chat` usando o client HTTP criado na Fase 1.
  - [ ] Enviar sempre o header `Authorization: Bearer <token>`.
  - [ ] Usar o campo `response` do JSON retornado para exibir a mensagem do agente.
- **Histórico de conversas (opcional)**
  - [ ] Listar sessões usando:
    - `GET {NEXT_PUBLIC_API_BASE_URL}/api/conversations/sessions`
  - [ ] Carregar histórico de uma sessão com:
    - `GET {NEXT_PUBLIC_API_BASE_URL}/api/conversations/sessions/{session_id}`
  - [ ] Conectar essas informações aos componentes de histórico no frontend.

### Fase 4 – Redução do uso de Supabase

Depois que login, usuário logado e chat estiverem 100% via backend:

- **Auth**
  - [ ] Remover `SupabaseProvider` e hooks que usam `supabase.auth` para login/logout.
- **Dados complementares**
  - [ ] Mapear quais dados ainda residem apenas no Supabase (ex.: billing, subscriptions).
  - [ ] Decidir se:
    - Mantém Supabase só para Stripe/billing, ou
    - Planeja uma migração posterior para o Postgres do `orkestrai-api` (fase separada).
- **Limpeza de código**
  - [ ] Remover chamadas a `utils/supabase/*` que não forem mais necessárias.
  - [ ] Remover referências a `NEXT_PUBLIC_SUPABASE_*` e `SUPABASE_SERVICE_ROLE_KEY` do código e do `.env.local`.

---

## Checklist resumido

- **Configuração**
  - [ ] Criar/atualizar `.env.local` com `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_BASE_URL` e variáveis existentes (Supabase, Stripe, OpenAI).
- **Infra**
  - [ ] Garantir `orkestrai-api` rodando (dev/prod) usando apenas sua configuração atual.
- **Integração de autenticação**
  - [ ] Implementar client HTTP no frontend usando `NEXT_PUBLIC_API_BASE_URL` + JWT.
  - [ ] Apontar telas de registro/login para `/api/auth/register` e `/api/auth/login`.
  - [ ] Usar `/api/auth/me` para carregar dados do usuário logado.
- **Integração de chat**
  - [ ] Trocar chamadas ao OpenAI direto pelo endpoint `/api/agents/chat` do backend.
  - [ ] (Opcional) Conectar histórico de conversas usando `/api/conversations/sessions/...`.
- **Desacoplamento do Supabase**
  - [ ] Remover dependências de Supabase da camada de auth.
  - [ ] Mapear e planejar migração de dados restantes do Supabase (se necessário).
  - [ ] Limpar variáveis de ambiente e utilitários relacionados ao Supabase quando não forem mais usados.


