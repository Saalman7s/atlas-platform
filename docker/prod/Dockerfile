# Multi-stage build for Next.js apps in monorepo
ARG NPM_REGISTRY=http://host.docker.internal:8081/repository/npm/

# ── deps ──────────────────────────────────────────────────
FROM localhost:5001/node:22-bookworm AS deps
ARG NPM_REGISTRY
ENV npm_config_registry=${NPM_REGISTRY}
WORKDIR /app

# Prisma's own postinstall hook otherwise tries to reach the network for
# engine checksums/binaries during `pnpm install` below, before the builder
# stage's offline engine setup even runs — skip it here too. CHECKPOINT_DISABLE
# turns off the CLI's own update-check network call (every `prisma` CLI
# invocation, including migrate deploy in the entrypoint at runtime).
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
ENV PRISMA_GENERATE_SKIP_AUTOINSTALL=true
ENV PRISMA_SKIP_POSTINSTALL_GENERATE=true
ENV CHECKPOINT_DISABLE=1

RUN npm install -g pnpm@11.5.0 --registry ${NPM_REGISTRY}

# Copy workspace files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY docker/.npmrc .npmrc

# Copy all package.json files
COPY packages/core/auth/package.json packages/core/auth/
COPY packages/core/config/package.json packages/core/config/
COPY packages/core/database/package.json packages/core/database/
COPY packages/core/nestjs/package.json packages/core/nestjs/
COPY packages/core/s3/package.json packages/core/s3/
COPY packages/core/sms/package.json packages/core/sms/
COPY packages/core/types/package.json packages/core/types/
COPY packages/core/ui/package.json packages/core/ui/
COPY packages/core/print/package.json packages/core/print/
COPY packages/core/persian-date/package.json packages/core/persian-date/
COPY packages/core/wp/package.json packages/core/wp/
COPY packages/core/excel-import/package.json packages/core/excel-import/
COPY packages/ai-print/core/package.json packages/ai-print/core/
COPY packages/ai-print/ai-providers/package.json packages/ai-print/ai-providers/
COPY packages/ai-print/image-pipeline/package.json packages/ai-print/image-pipeline/
COPY packages/ai-print/prompt-engine/package.json packages/ai-print/prompt-engine/
COPY packages/aatilis/aapanel/package.json packages/aatilis/aapanel/
COPY packages/aatilis/iranserver/package.json packages/aatilis/iranserver/
COPY packages/aatilis/monitoring/package.json packages/aatilis/monitoring/
COPY packages/aatilis/sms/package.json packages/aatilis/sms/
COPY packages/aatilis/zibal/package.json packages/aatilis/zibal/
COPY apps/etebar/package.json apps/etebar/
COPY apps/payroll/package.json apps/payroll/
COPY apps/ai-print/package.json apps/ai-print/
COPY apps/aatilis-panel/package.json apps/aatilis-panel/
COPY apps/mizban/package.json apps/mizban/

# Install dependencies
RUN pnpm install --registry ${NPM_REGISTRY}

# ── builder ───────────────────────────────────────────────
FROM localhost:5001/node:22-bookworm AS builder
ARG APP_NAME=etebar
ARG NPM_REGISTRY
ENV npm_config_registry=${NPM_REGISTRY}
ARG NEXT_PUBLIC_API_BASE_URL
WORKDIR /app

RUN npm install -g pnpm@11.5.0 --registry ${NPM_REGISTRY}

# Setup Prisma engines
COPY .prisma-engines/schema-engine-debian-openssl-3.0.x    /prisma-engines/schema-engine
COPY .prisma-engines/libquery_engine-debian-openssl-3.0.x.so.node /prisma-engines/libquery_engine.so.node
RUN chmod +x /prisma-engines/schema-engine

ENV PRISMA_SCHEMA_ENGINE_BINARY=/prisma-engines/schema-engine
ENV PRISMA_QUERY_ENGINE_LIBRARY=/prisma-engines/libquery_engine.so.node
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
ENV PRISMA_GENERATE_SKIP_AUTOINSTALL=true
ENV PRISMA_SKIP_POSTINSTALL_GENERATE=true
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}

# Copy node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Re-copy the container-side .npmrc (registry=host.docker.internal) — the
# root /.npmrc is excluded via .dockerignore, but re-asserting this
# explicitly here means any later change to what `COPY . .` brings in can't
# silently break registry resolution for the `pnpm build` / `npx prisma
# generate` steps below (neither passes --registry explicitly).
COPY docker/.npmrc .npmrc

# Clean any existing .next directories to prevent cache pollution
RUN find apps -name '.next' -type d -exec rm -rf {} + || true


# Build @atlas/sms package
RUN cd packages/core/sms && pnpm build

# Copy @atlas/sms to node_modules (replace symlink with actual files)
RUN rm -rf /app/node_modules/@atlas/sms && \
    mkdir -p /app/node_modules/@atlas && \
    cp -r /app/packages/core/sms /app/node_modules/@atlas/sms

# Build @aipp/core (source of truth for AI Print service/pricing constants,
# consumed by apps/ai-print since T5-3) and copy to node_modules the same way
# @atlas/sms is above, replacing the symlink with the built dist/ output.
RUN cd packages/ai-print/core && pnpm build

RUN rm -rf /app/node_modules/@aipp/core && \
    mkdir -p /app/node_modules/@aipp && \
    cp -r /app/packages/ai-print/core /app/node_modules/@aipp/core

# Generate Prisma clients and build. Prisma 7 moved the datasource url out
# of the schema files and into prisma.config.<app>.ts, so generate needs
# --config instead of --schema.
RUN cd packages/core/database && \
    npx prisma generate --config=prisma.config.etebar.ts && \
    npx prisma generate --config=prisma.config.payroll.ts && \
    npx prisma generate --config=prisma.config.ai-print.ts && \
    npx prisma generate --config=prisma.config.mizban.ts && \
    cd /app/apps/${APP_NAME} && \
    npx next build

# Materialize a flat, self-contained copy of the Prisma CLI + its runtime
# deps for the runner stage. Next's standalone output only traces the app's
# own runtime deps (@prisma/client) — the CLI is needed separately by
# entrypoint.sh for `prisma migrate deploy`. Under node-linker=hoisted these
# packages are NOT flat at node_modules root; each one's own dependencies
# resolve through pnpm's virtual store (its own .pnpm/<pkg>@<version>/node_modules/
# scope), so a plain COPY of node_modules/@prisma/* from the runner stage
# finds nothing there. `cp -rL` dereferences every symlink it walks,
# flattening each package's real content into one self-sufficient directory
# that resolves the same way regardless of how pnpm happened to hoist things.
RUN mkdir -p /prisma-runtime/node_modules/@prisma && \
    cp -rL node_modules/prisma /prisma-runtime/node_modules/prisma && \
    cp -rL node_modules/.pnpm/@prisma+config@*/node_modules/@prisma/config /prisma-runtime/node_modules/@prisma/config && \
    cp -rL node_modules/.pnpm/@prisma+engines@*/node_modules/@prisma/engines /prisma-runtime/node_modules/@prisma/engines && \
    cp -rL node_modules/.pnpm/@prisma+debug@*/node_modules/@prisma/debug /prisma-runtime/node_modules/@prisma/debug && \
    cp -rL node_modules/.pnpm/@prisma+engines-version@*/node_modules/@prisma/engines-version /prisma-runtime/node_modules/@prisma/engines-version && \
    cp -rL node_modules/.pnpm/@prisma+fetch-engine@*/node_modules/@prisma/fetch-engine /prisma-runtime/node_modules/@prisma/fetch-engine && \
    cp -rL node_modules/.pnpm/@prisma+get-platform@*/node_modules/@prisma/get-platform /prisma-runtime/node_modules/@prisma/get-platform && \
    cp -rL node_modules/.pnpm/@prisma+config@*/node_modules/jiti /prisma-runtime/node_modules/jiti && \
    cp -rL node_modules/bcryptjs /prisma-runtime/node_modules/bcryptjs

# ── runner ────────────────────────────────────────────────
FROM localhost:5001/node:22-bookworm-slim AS runner
ARG APP_NAME=etebar
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV APP_NAME=${APP_NAME}

# openssl provides libssl3/libcrypto3 required by the Prisma query engine
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy standalone output
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP_NAME}/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP_NAME}/public ./apps/${APP_NAME}/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/${APP_NAME}/.next/static ./apps/${APP_NAME}/.next/static

# Copy Prisma schemas for migrations
COPY --from=builder /app/packages/core/database/prisma/etebar  ./prisma/etebar
COPY --from=builder /app/packages/core/database/prisma/payroll ./prisma/payroll
COPY --from=builder /app/packages/core/database/prisma/ai-print ./prisma/ai-print
COPY --from=builder /app/packages/core/database/prisma/mizban ./prisma/mizban

# Copy Prisma 7 config files (datasource url lives here now, not in the
# schema files above) — each one's relative `schema:` path resolves against
# its own location, so these must sit next to the ./prisma/<app> dirs above.
COPY --from=builder /app/packages/core/database/prisma.config.etebar.ts  ./prisma.config.etebar.ts
COPY --from=builder /app/packages/core/database/prisma.config.payroll.ts ./prisma.config.payroll.ts
COPY --from=builder /app/packages/core/database/prisma.config.ai-print.ts ./prisma.config.ai-print.ts
COPY --from=builder /app/packages/core/database/prisma.config.mizban.ts  ./prisma.config.mizban.ts

# Copy Prisma CLI packages for runtime migrations. Next standalone output does
# not trace build/dev tools such as prisma, but the entrypoint needs the CLI.
# Sourced from the flat, dereferenced staging dir built above (not
# /app/node_modules directly — see the comment on that RUN step for why).
COPY --from=builder /prisma-runtime/node_modules/prisma ./node_modules/prisma
COPY --from=builder /prisma-runtime/node_modules/@prisma/engines ./node_modules/@prisma/engines
COPY --from=builder /prisma-runtime/node_modules/@prisma/config ./node_modules/@prisma/config
COPY --from=builder /prisma-runtime/node_modules/@prisma/debug ./node_modules/@prisma/debug
COPY --from=builder /prisma-runtime/node_modules/@prisma/engines-version ./node_modules/@prisma/engines-version
COPY --from=builder /prisma-runtime/node_modules/@prisma/fetch-engine ./node_modules/@prisma/fetch-engine
COPY --from=builder /prisma-runtime/node_modules/@prisma/get-platform ./node_modules/@prisma/get-platform
COPY --from=builder /prisma-runtime/node_modules/jiti ./node_modules/jiti

# Copy bcryptjs for seed scripts
COPY --from=builder /prisma-runtime/node_modules/bcryptjs ./node_modules/bcryptjs
RUN mkdir -p node_modules/.bin && \
    ln -sf ../prisma/build/index.js node_modules/.bin/prisma

# Copy Prisma engines
COPY --from=builder /prisma-engines/libquery_engine.so.node /prisma-engines/libquery_engine.so.node
COPY --from=builder /prisma-engines/schema-engine /prisma-engines/schema-engine
RUN chmod +x /prisma-engines/schema-engine

ENV PRISMA_QUERY_ENGINE_LIBRARY=/prisma-engines/libquery_engine.so.node
ENV PRISMA_SCHEMA_ENGINE_BINARY=/prisma-engines/schema-engine
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
# Disables the Prisma CLI's own update-check network call, made on every
# invocation (including `migrate deploy` in entrypoint.sh at container start).
ENV CHECKPOINT_DISABLE=1

# Copy entrypoint script
COPY docker/prod/entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# دایرکتوری عمومی برای فایل‌های آپلودی apps (مثل عکس مددجو در mizban)؛ mount شدن یک named
# volume روی زیرشاخه‌ای از این مسیر نیاز به مالکیت از پیش برای کاربر غیر-root کانتینر دارد.
RUN mkdir -p /app/uploads && chown -R nextjs:nodejs /app/uploads

USER nextjs
EXPOSE 3000

ENTRYPOINT ["/entrypoint.sh"]
