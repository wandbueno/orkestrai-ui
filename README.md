# OrkestrAI UI

Interface web moderna para a plataforma OrkestrAI, construída com Next.js 14, React, TypeScript e Tailwind CSS.

## 🎯 O que é?

OrkestrAI UI é o frontend da plataforma OrkestrAI, fornecendo uma interface intuitiva para:

- **Gerenciar agentes de IA** - Criar, editar e organizar seus agentes
- **Conversar com agentes** - Interface de chat interativa e moderna
- **Gerenciar arquivos** - Upload e organização de documentos para RAG
- **Biblioteca de agentes** - Explorar agentes públicos da comunidade
- **Dashboard** - Visão geral do uso e estatísticas
- **Autenticação** - Sistema completo de login e registro

## 🚀 Quick Start

### Pré-requisitos

- **Node.js** LTS (18.x ou superior)
- **npm** ou **yarn**
- Backend API rodando em `http://localhost:8001`

### Instalação e Execução

```bash
# 1. Clonar repositório
git clone https://github.com/seu-usuario/orkestrai-ui.git
cd orkestrai-ui

# 2. Instalar dependências
npm install

# 3. Configurar variáveis de ambiente
cp env.template .env.local

# 4. Editar .env.local com suas configurações
# NEXT_PUBLIC_API_URL=http://localhost:8001
# NEXT_PUBLIC_SUPABASE_URL=sua_url_supabase
# NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anonima

# 5. Iniciar servidor de desenvolvimento
npm run dev

# 6. Acessar no navegador
# http://localhost:3000
```

## ⚙️ Configuração

### Variáveis de Ambiente (.env.local)

```env
# URL da API Backend (obrigatório)
NEXT_PUBLIC_API_URL=http://localhost:8001

# Supabase (para autenticação)
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anonima_supabase

# Opcional: Configurações adicionais
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Verificar Configuração

```bash
# Verificar se a API está acessível
curl http://localhost:8001/health

# Se retornar {"status": "ok"}, está tudo certo!
```

## 🏗️ Estrutura do Projeto

```
orkestrai-ui/
├── app/                    # Rotas Next.js 14 (App Router)
│   ├── agents/            # Páginas de agentes
│   ├── ai-chat/           # Interface de chat
│   ├── dashboard/         # Dashboard principal
│   ├── files/             # Gerenciamento de arquivos
│   └── ...
│
├── components/            # Componentes React
│   ├── dashboard/        # Componentes do dashboard
│   │   ├── agents/       # Componentes de agentes
│   │   └── ai-chat/     # Componentes de chat
│   ├── ui/               # Componentes Shadcn UI
│   └── ...
│
├── lib/                   # Bibliotecas e utilitários
│   ├── apiClient.ts      # Cliente HTTP para API
│   ├── auth.ts           # Utilitários de autenticação
│   └── utils.ts          # Funções auxiliares
│
├── types/                 # Definições TypeScript
├── utils/                 # Utilitários diversos
└── public/                # Arquivos estáticos
```

## 📦 Scripts Disponíveis

```bash
# Desenvolvimento
npm run dev              # Inicia servidor de desenvolvimento
npm run build            # Build para produção
npm run start            # Inicia servidor de produção
npm run lint             # Executa ESLint

# Análise
npm run analyze          # Analisa bundle size
```

## 🎨 Tecnologias Utilizadas

- **Next.js 14** - Framework React com App Router
- **React 18** - Biblioteca UI
- **TypeScript** - Tipagem estática
- **Tailwind CSS** - Estilização utility-first
- **Shadcn UI** - Componentes UI acessíveis
- **Heroicons** - Ícones SVG
- **Sonner** - Notificações toast
- **Zustand** - Gerenciamento de estado (quando necessário)

## 🔧 Desenvolvimento

### Estrutura de Rotas (App Router)

```typescript
// app/agents/page.tsx - Lista de agentes
// app/agents/[id]/page.tsx - Detalhes do agente
// app/agents/[id]/edit/page.tsx - Editar agente
// app/agents/new/page.tsx - Criar novo agente
// app/ai-chat/page.tsx - Interface de chat
// app/dashboard/page.tsx - Dashboard principal
```

### Componentes Principais

- **DashboardLayout** - Layout principal com sidebar
- **Chat** - Interface de chat com streaming
- **ListAgents** - Lista e gerenciamento de agentes
- **CreateAgent** - Formulário de criação de agentes
- **FileManager** - Gerenciador de arquivos

### Integração com API

```typescript
// Exemplo de uso do apiClient
import { apiClient } from '@/lib/apiClient';

// GET request
const agents = await apiClient.get('/api/agents');

// POST request
const newAgent = await apiClient.post('/api/agents', {
  name: 'Meu Agente',
  model: 'gemini-2.0-flash-exp'
});

// POST com streaming
await apiClient.postStream('/api/agents/chat/stream', data, (chunk) => {
  console.log('Chunk recebido:', chunk);
});
```

## 🐳 Docker

### Desenvolvimento com Docker

```bash
# Build da imagem
docker build -t orkestrai-ui .

# Executar container
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=http://localhost:8001 \
  orkestrai-ui
```

### Docker Compose

```bash
# Usar docker-compose.prod.yml para produção
docker-compose -f docker-compose.prod.yml up -d
```

## 🚀 Deploy em Produção

### Build de Produção

```bash
# Build otimizado
npm run build

# Testar build localmente
npm run start
```

### Variáveis de Ambiente em Produção

Certifique-se de configurar:

```env
NEXT_PUBLIC_API_URL=https://api.orkestrai.com.br
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anonima
```

### Deploy no Vercel (Recomendado)

```bash
# Instalar Vercel CLI
npm i -g vercel

# Deploy
vercel

# Deploy em produção
vercel --prod
```

### Deploy Manual

```bash
# Build
npm run build

# Os arquivos estarão em .next/
# Servir com seu servidor web preferido (nginx, Apache, etc.)
```

## 🧪 Testes

```bash
# Executar testes (quando implementados)
npm test

# Testes com watch
npm test -- --watch
```

## 🐛 Troubleshooting

### Problema: Erro de conexão com API

```bash
# Verificar se API está rodando
curl http://localhost:8001/health

# Verificar variável de ambiente
echo $NEXT_PUBLIC_API_URL

# Deve ser: http://localhost:8001
```

### Problema: Erro de build

```bash
# Limpar cache e node_modules
rm -rf .next node_modules
npm install
npm run build
```

### Problema: Porta 3000 já em uso

```bash
# Usar outra porta
PORT=3001 npm run dev

# Ou matar processo na porta 3000
lsof -ti:3000 | xargs kill -9
```

## 📚 Documentação Adicional

- [Next.js Documentation](https://nextjs.org/docs)
- [Shadcn UI Components](https://ui.shadcn.com/)
- [Tailwind CSS](https://tailwindcss.com/docs)

## 📝 Exemplo Completo de Uso

### 1. Subir o Backend API primeiro

```bash
# Em outro terminal, suba a API
git clone https://github.com/seu-usuario/orkestrai-api.git
cd orkestrai-api
docker-compose up -d

# Aguarde alguns segundos e verifique
curl http://localhost:8001/health
```

### 2. Configurar e iniciar o Frontend

```bash
# No diretório orkestrai-ui
cd orkestrai-ui

# Instalar dependências
npm install

# Configurar variáveis de ambiente
cp env.template .env.local

# Editar .env.local
# NEXT_PUBLIC_API_URL=http://localhost:8001
# NEXT_PUBLIC_SUPABASE_URL=sua_url_supabase
# NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_anonima

# Iniciar servidor de desenvolvimento
npm run dev
```

### 3. Acessar a aplicação

1. Abra `http://localhost:3000` no navegador
2. Crie uma conta ou faça login
3. Crie seu primeiro agente
4. Comece a conversar!

### 4. Criar um agente via interface

1. Vá para "Agentes" → "Novo Agente"
2. Preencha:
   - Nome: "Meu Assistente"
   - Modelo: "gemini-2.0-flash-exp"
   - Instruções: "Você é um assistente útil..."
3. Salve o agente
4. Clique no agente para começar a conversar

## 🆘 Suporte

- **Issues:** [GitHub Issues](https://github.com/seu-usuario/orkestrai-ui/issues)

---

**OrkestrAI UI** - Interface moderna para orquestração de agentes de IA

Desenvolvido com ❤️ usando Next.js, React, TypeScript e Tailwind CSS
