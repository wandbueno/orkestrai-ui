# Arquitetura de Autenticação

## Por que temos `auth_token` em Cookies E localStorage?

### Cookies (HttpOnly)
- **Segurança**: Não acessível via JavaScript, protege contra ataques XSS
- **Automático**: Enviado automaticamente com todas as requisições HTTP
- **Server-side**: Usado para autenticação em Server Components, API Routes e Middleware
- **Domain**: `.orkestrai.com.br` em produção para funcionar em subdomínios

### localStorage
- **Conveniência**: Componentes client-side precisam do token para fazer requisições diretas
- **API Client**: Usado pelo `apiClient` para adicionar o header `Authorization: Bearer <token>`
- **Sincronização**: Sincronizado com o cookie via componente `TokenSync`

## Fluxo de Autenticação

### Login
1. Usuário faz login (email/senha ou OAuth)
2. Backend retorna `access_token`
3. **Cookie criado**: `auth_token` em cookie HttpOnly (server-side)
4. **localStorage sincronizado**: `TokenSync` copia token do cookie para localStorage
5. Redirecionamento para `/ai-chat`

### Logout
1. Usuário clica em "Sair"
2. **Cookie deletado**: Múltiplas tentativas (com/sem domain) + headers Set-Cookie explícitos
3. **localStorage limpo**: Removido `auth_token`, `orkestrai_sessions_cache`, etc.
4. Redirecionamento para `/signin?cleared=true`
5. **Proteção**: Nenhum componente cria cookie quando `cleared=true`

## Proteções Implementadas

### 1. Bloqueio de Criação de Cookie após Logout
- `app/signin/page.tsx`: Verifica `cleared=true` ANTES de processar tokens OAuth
- `app/api/auth/callback/google/route.ts`: Não cria cookie se `cleared=true`
- `app/api/auth/token/route.ts`: Retorna `null` quando `cleared=true` ou `/signin`

### 2. Bloqueio de Sincronização após Logout
- `TokenSync.tsx`: Não sincroniza quando `cleared=true` ou `/signin`
- `ModelContext.tsx`: Não sincroniza quando `cleared=true` ou `/signin`
- `Links.tsx`: Não sincroniza quando `cleared=true` ou `/signin`

### 3. Deleção Explícita de Cookie
- `app/api/auth/logout/route.ts`: Headers `Set-Cookie` explícitos para garantir deleção
- `app/signin/page.tsx`: Deleta cookie explicitamente quando `cleared=true`
- Múltiplas tentativas: Com domain, sem domain, `cookieStore.delete()`, headers explícitos

## Componentes Principais

### TokenSync (`components/auth/TokenSync.tsx`)
- Sincroniza token do cookie (HttpOnly) para localStorage
- Executa no mount e quando a janela ganha foco
- **Não sincroniza** quando `cleared=true` ou está em `/signin`

### apiClient (`lib/apiClient.ts`)
- Usa token do localStorage para adicionar header `Authorization`
- Métodos: `setToken()`, `removeToken()`, `getToken()`

### Middleware (`proxy.ts`)
- Verifica cookie `auth_token` para proteger rotas
- Redireciona usuários não autenticados para `/signin`
- **Não redireciona** quando `cleared=true` está presente

## Segurança

### HttpOnly Cookies
- Protege contra XSS: JavaScript não pode acessar o cookie
- Apenas servidor pode ler/escrever via `cookies()` do Next.js

### Secure Flag
- Apenas em produção: `secure: true` força HTTPS
- Desenvolvimento: `secure: false` para funcionar em `localhost`

### SameSite: Lax
- Protege contra CSRF: Cookie não é enviado em requisições cross-site
- Permite navegação normal (cliques em links)

### Domain: `.orkestrai.com.br`
- Funciona em todos os subdomínios
- Apenas em produção

## Problemas Resolvidos

### 1. Token Restaurado após Logout
**Problema**: Componentes sincronizavam token do cookie para localStorage após logout
**Solução**: Bloqueio de sincronização quando `cleared=true` ou `/signin`

### 2. Cookie Recriado após Logout
**Problema**: OAuth callbacks ou redirects criavam cookie novamente
**Solução**: Verificação de `cleared=true` antes de criar qualquer cookie

### 3. Cookie Não Deletado
**Problema**: Cookie não era deletado corretamente (domain mismatch)
**Solução**: Múltiplas tentativas + headers `Set-Cookie` explícitos

### 4. Browser History Restaura Estado Autenticado
**Problema**: Botão voltar do navegador restaurava estado autenticado
**Solução**: `window.location.replace()` + script inline em `/signin?cleared=true`
