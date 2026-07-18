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
COPY packages/aatilis/zibal/package.json packages/aatilis/zibal/
COPY packages/aatilis/woocommerce/package.json packages/aatilis/woocommerce/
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

# The workspace root manifest/lockfile must be present before any `pnpm`
# invocation below, even a directory-scoped `pnpm build` — without them
# pnpm doesn't recognize this as a workspace member and falls back to
# treating packages/core/sms as a standalone project, which makes it try to
# verify/install its deps against the registry instead of just using what's
# already in the copied node_modules (observed as registry timeouts under
# concurrent builds).
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY docker/.npmrc .npmrc

# Copy and build @atlas/sms and @aipp/core *before* the bulk `COPY . .`
# below, using only each package's own files. `COPY . .` hashes the whole
# repo as one layer, so if it ran first, any unrelated change anywhere in
# the monorepo (a different app, a doc, docker-compose.prod.yml, ...) would
# bust the cache for these RUN steps too, forcing an unnecessary rebuild of
# packages that didn't actually change. Scoping their COPY to just their own
# directory keeps their build cache valid independent of everything else.
COPY packages/core/sms/package.json packages/core/sms/package.json
COPY packages/core/sms/tsconfig.json packages/core/sms/tsconfig.json
COPY packages/core/sms/src packages/core/sms/src
RUN cd packages/core/sms && pnpm build

# Copy @atlas/sms to node_modules (replace symlink with actual files)
RUN rm -rf /app/node_modules/@atlas/sms && \
    mkdir -p /app/node_modules/@atlas && \
    cp -r /app/packages/core/sms /app/node_modules/@atlas/sms

# Build @aipp/core (source of truth for AI Print service/pricing constants,
# consumed by apps/ai-print since T5-3) and copy to node_modules the same way
# @atlas/sms is above, replacing the symlink with the built dist/ output.
# Its tsconfig extends the loose shared base at packages/ root (not part of
# any package.json, so turbo/pnpm don't carry it — copy it explicitly).
COPY packages/tsconfig.base.json packages/tsconfig.base.json
COPY packages/ai-print/core/package.json packages/ai-print/core/package.json
COPY packages/ai-print/core/tsconfig.json packages/ai-print/core/tsconfig.json
COPY packages/ai-print/core/src packages/ai-print/core/src
RUN cd packages/ai-print/core && pnpm build

RUN rm -rf /app/node_modules/@aipp/core && \
    mkdir -p /app/node_modules/@aipp && \
    cp -r /app/packages/ai-print/core /app/node_modules/@aipp/core

# Copy the rest of the source code.
COPY . .

# Re-copy the container-side .npmrc (registry=host.docker.internal) — the
# root /.npmrc is excluded via .dockerignore, but re-asserting this
# explicitly here means any later change to what `COPY . .` brings in can't
# silently break registry resolution for the `npx prisma generate` step
# below (it doesn't pass --registry explicitly).
COPY docker/.npmrc .npmrc

# Clean any existing .next directories to prevent cache pollution
RUN find apps -name '.next' -type d -exec rm -rf {} + || true

# Generate Prisma clients and build. Prisma 7 moved the datasource url out
# of the schema files and into prisma.config.<app>.ts, so generate needs
# --config instead of --schema.
RUN cd packages/core/database && \
    npx prisma generate --config=prisma.config.etebar.ts && \
    npx prisma generate --config=prisma.config.payroll.ts && \
    npx prisma generate --config=prisma.config.ai-print.ts && \
    npx prisma generate --config=prisma.config.mizban.ts && \
    npx prisma generate --config=prisma.config.aatilis.ts && \
    cd /app/apps/${APP_NAME} && \
    npx next build

# Materialize a self-contained copy of the Prisma CLI + adapter for the
# runner stage. Next's standalone output only traces each app's own direct
# runtime deps, and even with `outputFileTracingIncludes` (see each app's
# next.config.ts) it only copies whatever files it can statically resolve —
# it does NOT reliably recreate the pnpm symlink topology for packages
# resolved outside the app's own directory (verified empirically: manual
# `cp -rL` of individual @prisma/* packages kept surfacing more missing
# transitive deps, e.g. @prisma/engines needing @prisma/debug from a SIBLING
# location, @prisma/adapter-pg needing pg + driver-adapter-utils, `pg` itself
# needing pg-types, etc. — Prisma 7's CLI dependency tree is much deeper than
# 6.x, with @prisma/dev + @prisma/studio-core now hard dependencies).
# `pnpm deploy` is pnpm's own supported mechanism for producing a correct,
# self-contained dependency closure for exactly this kind of isolated
# node-linker setup (already used the same way in Dockerfile.api) — use it
# here too instead of hand-curating individual package copies.
# @prisma/adapter-pg and @prisma/client-runtime-utils are declared as
# dependencies of @atlas/database (not just each app's own package.json)
# specifically so this one `pnpm deploy` picks them up too. `prisma` itself
# was moved from devDependencies to dependencies in that package for the
# same reason — `deploy --prod` would otherwise drop it.
# NOTE: this closure is ~290MB (not just a few MB) — @prisma/dev and
# @prisma/studio-core add real weight as of 7.8.0; there is currently no
# slimmer CLI-only distribution. Revisit if Prisma ships one.
RUN pnpm --filter=@atlas/database deploy --prod /prisma-runtime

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

# Copy Prisma schemas + prisma.config.<app>.ts for migrations. `pnpm deploy`
# copies @atlas/database's entire source tree (not just package.json-declared
# files), so both land together at /prisma-runtime already — each config's
# relative `schema:` path resolves against its own location, so they must
# stay siblings the same way they were in packages/core/database.
COPY --from=builder /prisma-runtime/prisma ./prisma
COPY --from=builder /prisma-runtime/prisma.config.etebar.ts ./prisma.config.etebar.ts
COPY --from=builder /prisma-runtime/prisma.config.payroll.ts ./prisma.config.payroll.ts
COPY --from=builder /prisma-runtime/prisma.config.ai-print.ts ./prisma.config.ai-print.ts
COPY --from=builder /prisma-runtime/prisma.config.mizban.ts ./prisma.config.mizban.ts
COPY --from=builder /prisma-runtime/prisma.config.aatilis.ts ./prisma.config.aatilis.ts

# Copy the Prisma CLI + @prisma/adapter-pg + @prisma/client-runtime-utils for
# runtime migrations. Next's standalone output only traces each app's own
# statically-reachable deps, and doesn't reliably materialize prisma/the CLI
# (a build/dev tool) or reconstruct the pnpm symlink topology these packages
# need — `pnpm deploy` (see the RUN step in the builder stage) already
# produced a correct, self-contained node_modules for these; merge it in
# here rather than hand-picking individual packages (that was tried and
# kept surfacing more missing transitive deps — Prisma 7's CLI tree is much
# deeper than 6.x). This also already includes a working node_modules/.bin/prisma.
COPY --from=builder /prisma-runtime/node_modules ./node_modules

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
