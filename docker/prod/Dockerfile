# ── Stage 1: deps ──────────────────────────────────────────
FROM docker.arvancloud.ir/node:22-bookworm AS deps
ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}
ARG NPM_REGISTRY=http://192.168.1.72:8081/repository/npm/
RUN npm install -g pnpm --registry http://192.168.1.72:8081/repository/npm/
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN sed -i 's|https://hub.megan.ir/repository/npm/|http://192.168.1.72:8081/repository/npm/|g' pnpm-lock.yaml
COPY packages/core/auth/package.json             packages/core/auth/package.json
COPY packages/core/config/package.json           packages/core/config/package.json
COPY packages/core/database/package.json         packages/core/database/package.json
COPY packages/core/nestjs/package.json           packages/core/nestjs/package.json
COPY packages/core/s3/package.json               packages/core/s3/package.json
COPY packages/core/types/package.json            packages/core/types/package.json
COPY packages/core/ui/package.json               packages/core/ui/package.json
COPY packages/core/print/package.json           packages/core/print/package.json
COPY packages/core/persian-date/package.json    packages/core/persian-date/package.json
COPY packages/core/wp/package.json               packages/core/wp/package.json
COPY packages/core/excel-import/package.json    packages/core/excel-import/package.json
COPY packages/ai-print/core/package.json         packages/ai-print/core/package.json
COPY packages/ai-print/ai-providers/package.json packages/ai-print/ai-providers/package.json
COPY packages/ai-print/image-pipeline/package.json packages/ai-print/image-pipeline/package.json
COPY packages/ai-print/prompt-engine/package.json  packages/ai-print/prompt-engine/package.json
COPY apps/etebar/package.json                    apps/etebar/package.json
COPY apps/payroll/package.json                   apps/payroll/package.json
COPY apps/ai-print/package.json                  apps/ai-print/package.json

RUN pnpm install
#          --frozen-lockfile
#          --registry http://192.168.1.72:8081/repository/npm/

# ── Stage 2: builder ───────────────────────────────────────
FROM docker.arvancloud.ir/node:22-bookworm AS builder
ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}
ARG NPM_REGISTRY=http://192.168.1.72:8081/repository/npm/
RUN npm install -g pnpm --registry http://192.168.1.72:8081/repository/npm/
WORKDIR /app

COPY .prisma-engines/schema-engine-debian-openssl-3.0.x    /prisma-engines/schema-engine
COPY .prisma-engines/libquery_engine-debian-openssl-3.0.x.so.node /prisma-engines/libquery_engine.so.node
RUN chmod +x /prisma-engines/schema-engine

ENV PRISMA_SCHEMA_ENGINE_BINARY=/prisma-engines/schema-engine
ENV PRISMA_QUERY_ENGINE_LIBRARY=/prisma-engines/libquery_engine.so.node
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
ENV PRISMA_GENERATE_SKIP_AUTOINSTALL=true

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter @atlas/database db:generate:all && \
    pnpm --filter ${APP_NAME} build && \
    mkdir -p /prisma-resolved/@prisma && \
    for pkg in engines debug engines-version fetch-engine get-platform config client; do \
      cp -rL node_modules/@prisma/$pkg /prisma-resolved/@prisma/$pkg; \
    done && \
    cp -rL node_modules/prisma /prisma-resolved/prisma && \
    cp -rL node_modules/jiti   /prisma-resolved/jiti && \
    cp -rL node_modules/.bin/prisma /prisma-resolved/prisma-bin

# ── Stage 3: runner ────────────────────────────────────────
FROM docker.arvancloud.ir/node:22-bookworm AS runner
ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Standalone output places server.js at apps/${APP_NAME}/server.js
# public and static must be co-located with server.js
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP_NAME}/.next/standalone ./
COPY --from=builder /app/apps/${APP_NAME}/public                     ./apps/${APP_NAME}/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP_NAME}/.next/static ./apps/${APP_NAME}/.next/static

COPY --from=builder /app/packages/core/database/prisma/etebar  ./prisma/etebar
COPY --from=builder /app/packages/core/database/prisma/payroll ./prisma/payroll
COPY --from=builder /app/packages/core/database/prisma/ai-print ./prisma/ai-print

# Copy prisma + all its transitive deps with symlinks fully resolved
COPY --from=builder /prisma-resolved/@prisma  ./node_modules/@prisma
COPY --from=builder /prisma-resolved/prisma   ./node_modules/prisma
COPY --from=builder /prisma-resolved/jiti     ./node_modules/jiti
COPY --from=builder /prisma-resolved/prisma-bin ./node_modules/.bin/prisma

# Copy bcryptjs for seed scripts
COPY --from=builder /app/node_modules/bcryptjs ./node_modules/bcryptjs

COPY --from=builder /prisma-engines/libquery_engine.so.node /prisma-engines/libquery_engine.so.node
COPY --from=builder /prisma-engines/schema-engine            /prisma-engines/schema-engine
RUN chmod +x /prisma-engines/schema-engine
ENV PRISMA_QUERY_ENGINE_LIBRARY=/prisma-engines/libquery_engine.so.node
ENV PRISMA_SCHEMA_ENGINE_BINARY=/prisma-engines/schema-engine
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1

COPY docker/prod/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:3000/', r => process.exit(r.statusCode < 500 ? 0 : 1)).on('error', () => process.exit(1))"

ENTRYPOINT ["/entrypoint.sh"]
