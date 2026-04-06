# ── Stage 1: builder ──────────────────────────────────────
FROM docker.arvancloud.ir/node:22-alpine AS builder

ENV COREPACK_ENABLE_STRICT=0
RUN npm config set registry https://mirror-npm.runflare.com && \
    npm install -g pnpm --registry https://mirror-npm.runflare.com
WORKDIR /app

# Install deps first (layer cache)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/tsconfig.base.json packages/tsconfig.base.json
COPY services/ai-print-api/package.json services/ai-print-api/package.json
COPY packages/ai-print/core/package.json packages/ai-print/core/package.json
COPY packages/ai-print/prompt-engine/package.json packages/ai-print/prompt-engine/package.json
COPY packages/ai-print/ai-providers/package.json packages/ai-print/ai-providers/package.json
COPY packages/ai-print/image-pipeline/package.json packages/ai-print/image-pipeline/package.json
COPY packages/core/wp/package.json packages/core/wp/package.json

RUN pnpm config set registry https://mirror-npm.runflare.com && \
    pnpm install --frozen-lockfile --no-verify-store-integrity

# Copy source and build
COPY packages/ai-print ./packages/ai-print
COPY packages/core/wp ./packages/core/wp
COPY services/ai-print-api ./services/ai-print-api

RUN pnpm --filter @aipp/core build \
  && pnpm --filter @aipp/prompt-engine build \
  && pnpm --filter @aipp/ai-providers build \
  && pnpm --filter @aipp/image-pipeline build \
  && pnpm --filter @atlas/wp build \
  && pnpm --filter @atlas/ai-print-api exec prisma generate --schema prisma/schema.prisma \
  && pnpm --filter @atlas/ai-print-api build

# Prune dev dependencies
RUN pnpm --filter @atlas/ai-print-api deploy --prod /app/deploy

# ── Stage 2: runner ───────────────────────────────────────
FROM docker.arvancloud.ir/node:22-alpine AS runner

RUN npm config set registry https://mirror-npm.runflare.com
WORKDIR /app
ENV NODE_ENV=production

# Copy only pruned production artifacts
COPY --from=builder /app/deploy/node_modules ./node_modules
COPY --from=builder /app/services/ai-print-api/dist ./dist
COPY --from=builder /app/services/ai-print-api/prisma ./prisma
COPY --from=builder /app/services/ai-print-api/package.json ./package.json

# Copy built shared packages into node_modules
COPY --from=builder /app/packages/ai-print/core/dist ./node_modules/@aipp/core/dist
COPY --from=builder /app/packages/ai-print/prompt-engine/dist ./node_modules/@aipp/prompt-engine/dist
COPY --from=builder /app/packages/ai-print/ai-providers/dist ./node_modules/@aipp/ai-providers/dist
COPY --from=builder /app/packages/ai-print/image-pipeline/dist ./node_modules/@aipp/image-pipeline/dist
COPY --from=builder /app/packages/core/wp/dist ./node_modules/@atlas/wp/dist

COPY services/ai-print-api/docker-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 4010
ENTRYPOINT ["/entrypoint.sh"]
