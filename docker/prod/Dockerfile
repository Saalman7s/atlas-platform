# ── Stage 1: deps ─────────────────────────────────────────
FROM docker.arvancloud.ir/node:22-alpine AS deps
RUN npm install -g pnpm --registry https://mirror-npm.runflare.com
WORKDIR /app
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm config set registry https://mirror-npm.runflare.com && \
    pnpm install --frozen-lockfile

# ── Stage 2: builder ──────────────────────────────────────
FROM docker.arvancloud.ir/node:22-alpine AS builder
ARG APP_NAME=etebar
ENV APP_NAME=${APP_NAME}
RUN npm install -g pnpm --registry https://mirror-npm.runflare.com
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN pnpm --filter @atlas/database db:generate && \
    pnpm --filter ${APP_NAME} build

# ── Stage 3: runner ───────────────────────────────────────
FROM docker.arvancloud.ir/node:22-alpine AS runner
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

# Prisma schemas برای migration در startup
COPY --from=builder /app/packages/core/database/prisma/etebar ./prisma/etebar
COPY --from=builder /app/packages/core/database/prisma/payroll ./prisma/payroll
COPY --from=builder /app/packages/core/database/prisma/ai-print ./prisma/ai-print
COPY --from=builder /app/node_modules/.bin/prisma ./node_modules/.bin/prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma

COPY docker/prod/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1

ENTRYPOINT ["/entrypoint.sh"]
