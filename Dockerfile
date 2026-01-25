# Dockerfile para Next.js - Multi-stage build otimizado

# Stage 1: Dependencies
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Copiar arquivos de dependências
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps

# Stage 2: Builder
FROM node:20-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Variáveis de ambiente para build (NEXT_PUBLIC_* são embutidas no build)
# Essas serão passadas no momento do build via docker-compose ou GitHub Actions
ARG NEXT_PUBLIC_API_BASE_URL
ARG NEXT_PUBLIC_SITE_URL

# Definir valores padrão se não fornecidos
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL:-https://orkestrai.com.br}
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL:-https://orkestrai.com.br}
ENV NODE_ENV=production

# Build da aplicação
# Usar --no-lint para evitar erros de lint durante o build do Docker
RUN npm run build || (echo "Build failed, checking for errors..." && exit 1)

# Stage 3: Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

# Criar usuário não-root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copiar arquivos necessários
# IMPORTANTE: Para standalone mode, o Next.js precisa que public e .next/static
# estejam no mesmo nível que server.js
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# Garantir que os arquivos estáticos estão acessíveis
# O Next.js standalone serve arquivos de /public automaticamente quando estão no caminho correto
RUN ls -la /app/public/img/ || echo "Public directory check"

# Ajustar permissões
RUN chown -R nextjs:nodejs /app

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]

