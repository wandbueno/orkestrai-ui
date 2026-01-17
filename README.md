# OrkestrAI UI

Interface web da **OrkestrAI Saúde**, uma plataforma de orquestração de agentes de Inteligência Artificial voltada ao apoio de processos no setor de saúde, como triagem, pré-atendimento, agendamento, análise de documentos clínicos (RAG) e suporte à tomada de decisão.

Este repositório contém o frontend responsável por autenticação, navegação, gestão de agentes, conversas com streaming e gerenciamento de documentos.

## 🎯 O que é a OrkestrAI UI

A OrkestrAI UI fornece uma interface moderna e segura para:

- **Autenticação e controle de acesso** (login e permissões)
- **Gerenciamento de agentes de IA** (criar, editar e organizar)
- **Chat com streaming** para interação com agentes
- **Gerenciamento de documentos** para uso com RAG
- **Dashboard** com visão geral de uso e operações

A plataforma opera com acesso controlado por login e senha, seguindo boas práticas de segurança e privacidade, especialmente para o contexto de saúde.

## 🧠 Papel na Arquitetura

Na arquitetura da OrkestrAI Saúde, o frontend é responsável por:

- Ser o **ponto de entrada do usuário** (HTTPS)
- Aplicar **regras de sessão e autenticação**
- Consumir a **OrkestrAI API** para:
  - CRUD de agentes
  - Conversas com streaming
  - Upload e organização de arquivos (base para RAG)
- Oferecer uma **experiência de uso clara** para rotinas operacionais em saúde

## 🔐 Segurança e Privacidade

A OrkestrAI UI foi desenhada para apoiar princípios de segurança e LGPD:

- **Sessões autenticadas** e chamadas seguras à API
- **Acesso controlado** e governança por perfis (quando aplicável)
- **Interface pensada** para ambientes com dados sensíveis
- **Apoio à rastreabilidade** via logs e histórico de interações (gerenciado no backend)

## 🚀 Execução Rápida

### Pré-requisitos

- **Node.js LTS** (18+)
- **Backend OrkestrAI API** rodando localmente

### Iniciar o projeto

```bash
git clone https://github.com/EliasSantiago/orkestrai-ui.git
cd orkestrai-ui

npm install

cp env.template .env.local
# ajuste a variável abaixo

npm run dev
```

### Acesso

http://localhost:3000

## ⚙️ Configuração

### Variáveis de Ambiente

```env
NEXT_PUBLIC_API_URL=http://localhost:8001
```

### Verifique se a API está de pé

```bash
curl http://localhost:8001/health
```

## 🏗️ Estrutura do Projeto (Visão Geral)

```
orkestrai-ui/
├── app/            # Rotas (Next.js App Router)
├── components/     # Componentes reutilizáveis
├── lib/            # Cliente HTTP, auth helpers e utilitários
├── types/          # Tipos TypeScript
└── public/         # Assets estáticos
```

## 🧱 Stack Tecnológica

**Next.js** • **React** • **TypeScript** • **TailwindCSS** • **shadcn/ui**

## 🔗 Repositórios Relacionados

- **Backend (OrkestrAI API):** https://github.com/EliasSantiago/orkestrai-api
- **Modelos open source / inferência local (Tensoria):** https://github.com/EliasSantiago/tensoria
- **Plataforma:** https://orkestrai.com.br

## 📌 Observação Importante

A OrkestrAI Saúde pode operar com acesso restrito por convites em fases iniciais, para garantir controle de uso, segurança e qualidade da experiência.

Para fins de avaliação institucional ou demonstração, acessos controlados podem ser fornecidos mediante solicitação.

## 🧪 Scripts

```bash
npm run dev      # Inicia servidor de desenvolvimento
npm run build    # Build para produção
npm run start    # Inicia servidor de produção
npm run lint     # Executa ESLint
```
