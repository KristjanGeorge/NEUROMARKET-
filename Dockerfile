# marketplace-service — Multi-stage Dockerfile
FROM node:20-alpine AS builder

RUN corepack enable

WORKDIR /app

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY services/marketplace-service/package.json ./services/marketplace-service/

RUN pnpm install --frozen-lockfile

COPY services/marketplace-service/tsconfig.json ./services/marketplace-service/
COPY services/marketplace-service/src ./services/marketplace-service/src

RUN pnpm --filter marketplace-service build

# ── Production ────────────────────────────────────────────────────────────────
FROM node:20-alpine

RUN corepack enable

WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY services/marketplace-service/package.json ./services/marketplace-service/

RUN pnpm install --frozen-lockfile --prod

COPY --from=builder /app/services/marketplace-service/dist ./services/marketplace-service/dist

ENV NODE_ENV=production
EXPOSE 3003

HEALTHCHECK --interval=15s --timeout=10s --retries=5 \
  CMD wget -qO- http://localhost:3003/health || exit 1

CMD ["node", "services/marketplace-service/dist/index.js"]
