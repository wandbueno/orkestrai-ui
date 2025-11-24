# Migração do API Client para Axios

## 🎯 O que mudou?

O `apiClient.ts` foi completamente reescrito para usar **Axios** ao invés de `fetch` nativo.

## ✅ Vantagens do Axios

### 1. **Tratamento de Erros Robusto**
- Interceptors automáticos para capturar e processar erros
- Distinção clara entre erros de rede, erros de servidor e erros de cliente
- Mensagens de erro mais informativas e consistentes

### 2. **Conversão Automática de JSON**
- Não precisa mais chamar `.json()` manualmente
- Axios lida automaticamente com parsing e stringifying
- Melhor tratamento de respostas vazias

### 3. **Timeout Configurável**
- Timeout de 30 segundos por padrão
- Previne requisições travadas indefinidamente
- Pode ser ajustado por requisição se necessário

### 4. **Interceptors**
- **Request Interceptor**: Adiciona automaticamente o token de autenticação
- **Response Interceptor**: Processa erros de forma consistente
- Facilita adição de logging, retry logic, etc.

### 5. **Melhor Compatibilidade Cross-Browser**
- Axios funciona consistentemente em todos os browsers
- Resolve problemas específicos do Safari
- Não precisa de workarounds como `credentials: 'omit'`

### 6. **API Mais Simples**
```typescript
// Antes (fetch)
const response = await fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data)
});
const json = await response.json();

// Depois (axios)
const response = await axios.post(url, data);
// response.data já é o JSON parseado
```

## 🔧 Funcionalidades Mantidas

Todas as funcionalidades existentes foram mantidas:
- ✅ `get<T>(endpoint, requireAuth?, token?)`
- ✅ `post<T>(endpoint, data?, requireAuth?, token?)`
- ✅ `put<T>(endpoint, data?, requireAuth?)`
- ✅ `delete<T>(endpoint, requireAuth?)`
- ✅ `postStream(endpoint, data, onChunk, requireAuth?)` - usa fetch para streaming
- ✅ `setToken(token)` e `removeToken()`
- ✅ Detecção automática de IP para acesso mobile
- ✅ Suporte a autenticação via Bearer token

## 📦 Dependência Adicionada

```json
{
  "axios": "^1.x.x"
}
```

## 🎨 Tratamento de Erros Melhorado

### Antes (fetch)
```typescript
catch (error) {
  throw new Error(`Network error: ${error.message}`);
}
```

### Depois (axios)
```typescript
// Interceptor automático distingue entre:
- error.response   → Servidor respondeu com erro (4xx, 5xx)
- error.request    → Requisição feita mas sem resposta
- error.message    → Erro ao configurar requisição
```

## 🚀 Uso

O uso do `apiClient` permanece exatamente o mesmo:

```typescript
import { apiClient } from '@/lib/apiClient';

// GET
const agents = await apiClient.get('/api/agents');

// POST
const newAgent = await apiClient.post('/api/agents', agentData);

// PUT
const updated = await apiClient.put(`/api/agents/${id}`, updates);

// DELETE
await apiClient.delete(`/api/agents/${id}`);

// Streaming (ainda usa fetch internamente)
await apiClient.postStream('/api/chat', data, (chunk) => {
  console.log(chunk);
});
```

## 🔍 Debugging

Com Axios, você pode facilmente adicionar logging:

```typescript
// Em apiClient.ts, no constructor:
this.axiosInstance.interceptors.request.use((config) => {
  console.log('Request:', config.method?.toUpperCase(), config.url);
  return config;
});

this.axiosInstance.interceptors.response.use((response) => {
  console.log('Response:', response.status, response.config.url);
  return response;
});
```

## 📝 Notas

- **Streaming**: O método `postStream` ainda usa `fetch` porque Axios não suporta bem streams progressivos
- **Compatibilidade**: Totalmente retrocompatível - não requer mudanças nos componentes existentes
- **TypeScript**: Tipagem completa mantida com generics

