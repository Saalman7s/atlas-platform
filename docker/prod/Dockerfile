# ── Stage 1: deps ─────────────────────────────────────────
FROM docker.arvancloud.ir/node:22-bookworm
ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}
RUN npm install -g pnpm --registry https://hub.megan.ir/npm/
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/core/auth/package.json             packages/core/auth/package.json
COPY packages/core/config/package.json           packages/core/config/package.json
COPY packages/core/database/package.json         packages/core/database/package.json
COPY packages/core/nestjs/package.json           packages/core/nestjs/package.json
COPY packages/core/s3/package.json               packages/core/s3/package.json
COPY packages/core/types/package.json            packages/core/types/package.json
COPY packages/core/ui/package.json               packages/core/ui/package.json
COPY packages/core/wp/package.json               packages/core/wp/package.json
COPY packages/ai-print/core/package.json         packages/ai-print/core/package.json
COPY packages/ai-print/ai-providers/package.json packages/ai-print/ai-providers/package.json
COPY packages/ai-print/image-pipeline/package.json packages/ai-print/image-pipeline/package.json
COPY packages/ai-print/prompt-engine/package.json  packages/ai-print/prompt-engine/package.json
COPY apps/etebar/package.json                    apps/etebar/package.json
COPY apps/payroll/package.json                   apps/payroll/package.json
COPY apps/ai-print/package.json                  apps/ai-print/package.json

RUN pnpm install --frozen-lockfile --ignore-scripts

# ── Stage 2: builder ──────────────────────────────────────
FROM docker.arvancloud.ir/node:22-bookworm AS builder
ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}
ENV PRISMA_CLIENT_ENGINE_TYPE=binary
ENV PRISMA_CLI_QUERY_ENGINE_TYPE=binary
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
ENV PRISMA_SCHEMA_ENGINE_TYPE=binary
RUN npm install -g pnpm --registry https://hub.megan.ir/npm/
WORKDIR /app
COPY --from=0 /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter @atlas/database db:generate:all && \
    pnpm --filter ${APP_NAME} build

# ── Stage 3: runner ───────────────────────────────────────
FROM docker.arvancloud.ir/node:22-bookworm AS runner
ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/${APP_NAME}/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP_NAME}/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP_NAME}/.next/static ./.next/static

COPY --from=builder /app/packages/core/database/prisma/etebar  ./prisma/etebar
COPY --from=builder /app/packages/core/database/prisma/payroll ./prisma/payroll
COPY --from=builder /app/packages/core/database/prisma/ai-print ./prisma/ai-print
COPY --from=builder /app/node_modules/.bin/prisma  ./node_modules/.bin/prisma
COPY --from=builder /app/node_modules/@prisma      ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma       ./node_modules/prisma

COPY docker/prod/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

ENTRYPOINT ["/entrypoint.sh"]
