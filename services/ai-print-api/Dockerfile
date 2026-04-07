# ── Stage 1: deps ─────────────────────────────────────────
FROM docker.arvancloud.ir/node:22-bookworm
WORKDIR /app
ENV NODE_ENV=production
ENV PRISMA_CLI_QUERY_ENGINE_TYPE=wasm
ENV PRISMA_CLIENT_ENGINE_TYPE=wasm
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
ENV PRISMA_SCHEMA_ENGINE_TYPE=wasm
ENV PRISMA_GENERATE_SKIP_AUTOINSTALL=true
ENV PRISMA_SCHEMA_ENGINE_BINARY=/prisma-engines/schema-engine-debian-openssl-3.0.x
ENV PRISMA_QUERY_ENGINE_LIBRARY=/prisma-engines/libquery_engine-debian-openssl-3.0.x.so.node

RUN npm install -g pnpm --registry https://hub.megan.ir/npm/

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/tsconfig.base.json packages/tsconfig.base.json
COPY services/ai-print-api/package.json services/ai-print-api/package.json
COPY packages/ai-print/core/package.json packages/ai-print/core/package.json
COPY packages/ai-print/prompt-engine/package.json packages/ai-print/prompt-engine/package.json
COPY packages/ai-print/ai-providers/package.json packages/ai-print/ai-providers/package.json
COPY packages/ai-print/image-pipeline/package.json packages/ai-print/image-pipeline/package.json
COPY packages/core/wp/package.json packages/core/wp/package.json

RUN pnpm install --frozen-lockfile --ignore-scripts

# ── Stage 2: builder ──────────────────────────────────────
FROM docker.arvancloud.ir/node:22-bookworm AS builder
RUN npm install -g pnpm --registry https://hub.megan.ir/npm/
ENV PRISMA_CLI_QUERY_ENGINE_TYPE=binary
ENV PRISMA_CLIENT_ENGINE_TYPE=binary
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
ENV PRISMA_SCHEMA_ENGINE_TYPE=binary
ENV PRISMA_GENERATE_SKIP_AUTOINSTALL=true
WORKDIR /app
COPY .prisma-engines /prisma-engines/
COPY --from=0 /app/node_modules ./node_modules
COPY packages/ai-print ./packages/ai-print
COPY packages/core/wp ./packages/core/wp
COPY packages/core/database/prisma/ai-print ./packages/core/database/prisma/ai-print
COPY packages/tsconfig.base.json packages/tsconfig.base.json
COPY services/ai-print-api ./services/ai-print-api

RUN pnpm --filter @aipp/core build \
  && pnpm --filter @aipp/prompt-engine build \
  && pnpm --filter @aipp/ai-providers build \
  && pnpm --filter @aipp/image-pipeline build \
  && pnpm --filter @atlas/wp build \
  && pnpm --filter @atlas/ai-print-api exec prisma generate --schema /app/packages/core/database/prisma/ai-print/schema.prisma \
  && pnpm --filter @atlas/ai-print-api build
  
RUN pnpm --filter @atlas/ai-print-api deploy --prod /app/deploy

# ── Stage 3: runner ───────────────────────────────────────
FROM docker.arvancloud.ir/node:22-bookworm AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/deploy/node_modules ./node_modules
COPY --from=builder /app/services/ai-print-api/dist ./dist
COPY --from=builder /app/services/ai-print-api/prisma ./prisma
COPY --from=builder /app/services/ai-print-api/package.json ./package.json
COPY --from=builder /app/packages/ai-print/core/dist ./node_modules/@aipp/core/dist
COPY --from=builder /app/packages/ai-print/prompt-engine/dist ./node_modules/@aipp/prompt-engine/dist
COPY --from=builder /app/packages/ai-print/ai-providers/dist ./node_modules/@aipp/ai-providers/dist
COPY --from=builder /app/packages/ai-print/image-pipeline/dist ./node_modules/@aipp/image-pipeline/dist
COPY --from=builder /app/packages/core/wp/dist ./node_modules/@atlas/wp/dist

COPY services/ai-print-api/docker-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

EXPOSE 4010
ENTRYPOINT ["/entrypoint.sh"]
