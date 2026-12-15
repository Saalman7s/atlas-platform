# syntax=docker/dockerfile:1.7-labs
# ⚠️ رجیستری ایمیج پایه build-arg است، نه ثابت. لپ‌تاپ از nexus محلی
# (`localhost:5001`) می‌کشد، ولی سرور تعاونی به آن دسترسی ندارد و Docker Hub هم از
# ایران ۴۰۳ می‌دهد — آن‌جا باید `docker.arvancloud.ir` باشد (همان میرری که
# docker-compose.etebar-onprem.yml از قبل برای postgres/redis/minio استفاده می‌کند).
# بدون این، build روی سرور در همان خط اول FROM می‌ماند.
ARG BASE_IMAGE_REGISTRY=localhost:5001
# Multi-stage build for Next.js apps in monorepo. Uses `turbo prune --docker`
# (same pattern as docker/prod/Dockerfile.api) so each app only installs/builds
# its own real dependency closure instead of copying the whole monorepo —
# an unrelated change in any other app can no longer bust this app's cache.
ARG NPM_REGISTRY=http://host.docker.internal:8081/repository/npm/

# ── pruner: turbo prune to the real per-app dependency closure ────
FROM ${BASE_IMAGE_REGISTRY}/node:22-bookworm AS pruner
ARG NPM_REGISTRY
ENV npm_config_registry=${NPM_REGISTRY}
ARG APP_NAME=etebar
RUN npm install -g turbo@2.9.14 --registry ${NPM_REGISTRY}
WORKDIR /app
COPY . .
RUN turbo prune @atlas/${APP_NAME} --docker

# ── builder: install the pruned closure, generate Prisma, build ───
FROM ${BASE_IMAGE_REGISTRY}/node:22-bookworm AS builder
ARG APP_NAME=etebar
# aatilis-panel's app dir/package name doesn't match its Prisma schema dir
# (packages/core/database/prisma/aatilis, not .../aatilis-panel) — every
# other app's schema dir matches APP_NAME exactly. docker/docker-bake.hcl
# overrides this build-arg only for the aatilis-panel target.
ARG PRISMA_APP=${APP_NAME}
# Extra Prisma schemas this app imports directly (e.g. roshdaneh uses the
# bonyad-roshd and mizban clients too). Generated alongside PRISMA_APP.
ARG PRISMA_EXTRA_APPS=
ARG NPM_REGISTRY
ENV npm_config_registry=${NPM_REGISTRY}
ENV COREPACK_NPM_REGISTRY=${NPM_REGISTRY}
ARG NEXT_PUBLIC_API_BASE_URL
# aatilis-panel only: client-visible base domain for site preview/labels,
# must match the AATILIS_PANEL_BASE_DOMAIN this image is deployed with
# (docker/docker-bake.hcl's aatilis-panel target sets this build-arg; other
# apps just get an empty/unused env var).
ARG NEXT_PUBLIC_PANEL_BASE_DOMAIN
# Cap the V8 heap during `next build` on hosts that cannot afford Node's default.
# Empty (the default) leaves NODE_OPTIONS alone, so nothing changes for builds on
# the laptop or the tavonigas server. The pve1 node has 16GB with 8 of them held
# by a VM and zero swap, and a build that OOMs there does not just fail — the
# kernel picks the biggest process on the box, which is ERPNext, not us.
ARG NODE_BUILD_MEMORY_MB=
ENV NODE_OPTIONS=${NODE_BUILD_MEMORY_MB:+--max-old-space-size=${NODE_BUILD_MEMORY_MB}}
# Build native addons against the headers already inside the image instead of
# downloading them. better-sqlite3 has no prebuilt binary for this platform, so
# node-gyp compiles it and, by default, fetches node-vXX-headers.tar.gz from
# nodejs.org — which the pve1 box cannot reach (connection refused, same as
# Docker Hub and npmjs). The node images ship the headers under /usr/local, so
# pointing node-gyp at them removes the download for every builder, not just
# that one.
ENV npm_config_nodedir=/usr/local
WORKDIR /app

RUN --mount=type=cache,id=corepack-cache,target=/root/.cache/node/corepack \
    corepack enable && corepack prepare pnpm@11.5.0 --activate

# Prisma engines
COPY .prisma-engines/schema-engine-debian-openssl-3.0.x    /prisma-engines/schema-engine
COPY .prisma-engines/libquery_engine-debian-openssl-3.0.x.so.node /prisma-engines/libquery_engine.so.node
RUN chmod +x /prisma-engines/schema-engine

# Set Prisma env vars. CHECKPOINT_DISABLE turns off the CLI's own
# update-check network call, made on every `prisma` invocation below and by
# entrypoint.sh's `migrate deploy` at container start.
ENV PRISMA_SCHEMA_ENGINE_BINARY=/prisma-engines/schema-engine
ENV PRISMA_QUERY_ENGINE_LIBRARY=/prisma-engines/libquery_engine.so.node
ENV PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1
ENV PRISMA_GENERATE_SKIP_AUTOINSTALL=true
ENV PRISMA_SKIP_POSTINSTALL_GENERATE=true
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}
ENV NEXT_PUBLIC_PANEL_BASE_DOMAIN=${NEXT_PUBLIC_PANEL_BASE_DOMAIN}
# See docker/prod/Dockerfile.api for why: pnpm >=11's pre-run deps status
# check needs a TTY to confirm touching node_modules unless CI=true is set.
ENV CI=true

# Install deps for the pruned closure only (manifests → cacheable layer)
COPY --from=pruner /app/out/json/ .
COPY docker/.npmrc .npmrc
# ⚠️ رجیستری داخل .npmrc ثابت است، ولی build-arg باید حاکم باشد — وگرنه مرحلهٔ
# `pnpm deploy` (که برخلاف `pnpm install` فلگ --registry نمی‌گیرد) همیشه سراغ
# مقدار داخل فایل می‌رود. این دقیقاً دو بار build را شکست: یک بار وقتی .npmrc روی
# npmjs.org بود و شبکه EAI_AGAIN می‌داد، و یک بار وقتی روی nexus لپ‌تاپ بود و build
# روی سرور تعاونی اجرا می‌شد (که host.docker.internal آن‌جا nexus ندارد).
# nodedir در .npmrc و نه فقط ENV: pnpm اسکریپت‌های نصب را با کانفیگ خودش اجرا می‌کند و
# `npm_config_nodedir` محیطی را نادیده می‌گیرد — با ENV تنها، node-gyp باز هم سراغ
# nodejs.org رفت. از .npmrc خوانده می‌شود و better-sqlite3 با هدرهای داخل ایمیج ساخته می‌شود.
RUN sed -i "s|^registry=.*|registry=${NPM_REGISTRY}|" .npmrc && \
    printf '\nnodedir=/usr/local\n' >> .npmrc
# pnpm 11 خط nodedir ی .npmrc را هم به node-gyp نمی‌رساند (VKL-M9، ۱۴۰۵/۰۸/۱۲: build دو بار سر
# دانلود هدرها از nodejs.org قطع شد). کش node-gyp را از هدرهای خود ایمیج پر می‌کنیم تا دانلودی لازم نشود.
RUN --mount=type=cache,id=node-gyp-cache,target=/root/.cache/node-gyp \
    v=$(node -p process.versions.node) && d=/root/.cache/node-gyp/$v && \
    if [ ! -f "$d/installVersion" ]; then mkdir -p "$d/include" && cp -r /usr/local/include/node "$d/include/" && echo 11 > "$d/installVersion"; fi
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    --mount=type=cache,id=node-gyp-cache,target=/root/.cache/node-gyp \
    --mount=type=cache,id=corepack-cache,target=/root/.cache/node/corepack \
    --mount=type=cache,id=pnpm-metadata,target=/root/.cache/pnpm,sharing=locked \
    pnpm install --frozen-lockfile --registry ${NPM_REGISTRY} --store-dir=/pnpm/store --trust-lockfile

# Bring in the pruned source
COPY --from=pruner /app/out/full/ .

# Shared tsconfig base is a loose file at packages/ root (not part of any
# package.json), so turbo prune's package-graph walk does not copy it.
COPY packages/tsconfig.base.json packages/tsconfig.base.json

# Re-copy the container-side .npmrc (its registry= is rewritten below) — the
# pruned /app/out/full/.npmrc from the pruner stage's plain `COPY . .` is the
# host-oriented root one (excluded via .dockerignore normally, but the
# pruner stage doesn't apply .dockerignore inside the pruned output the same
# way), so re-assert the container one explicitly before any pnpm/prisma step
# below that doesn't pass --registry.
COPY docker/.npmrc .npmrc
# ⚠️ رجیستری داخل .npmrc ثابت است، ولی build-arg باید حاکم باشد — وگرنه مرحلهٔ
# `pnpm deploy` (که برخلاف `pnpm install` فلگ --registry نمی‌گیرد) همیشه سراغ
# مقدار داخل فایل می‌رود. این دقیقاً دو بار build را شکست: یک بار وقتی .npmrc روی
# npmjs.org بود و شبکه EAI_AGAIN می‌داد، و یک بار وقتی روی nexus لپ‌تاپ بود و build
# روی سرور تعاونی اجرا می‌شد (که host.docker.internal آن‌جا nexus ندارد).
# nodedir در .npmrc و نه فقط ENV: pnpm اسکریپت‌های نصب را با کانفیگ خودش اجرا می‌کند و
# `npm_config_nodedir` محیطی را نادیده می‌گیرد — با ENV تنها، node-gyp باز هم سراغ
# nodejs.org رفت. از .npmrc خوانده می‌شود و better-sqlite3 با هدرهای داخل ایمیج ساخته می‌شود.
RUN sed -i "s|^registry=.*|registry=${NPM_REGISTRY}|" .npmrc && \
    printf '\nnodedir=/usr/local\n' >> .npmrc

# Clean any existing .next directories to prevent cache pollution
RUN find apps -name '.next' -type d -exec rm -rf {} + || true

# Generate this app's Prisma client and build. Prisma 7 moved the datasource
# url out of the schema file and into prisma.config.<app>.ts, so generate
# needs --config instead of --schema. packages/core/database is now a real
# workspace dependency of every app (added specifically so turbo prune
# carries its whole directory — schema, migrations, seed scripts, all 5
# apps' prisma.config.*.ts — along automatically; no manual COPY needed).
# type=cache on .next/cache persists Next's own incremental build cache
# across builds on this daemon; id is keyed per APP_NAME so the five apps'
# caches don't collide.
RUN --mount=type=cache,id=next-cache-${APP_NAME},target=/app/apps/${APP_NAME}/.next/cache \
    cd packages/core/database && \
    for cfg in ${PRISMA_APP} ${PRISMA_EXTRA_APPS}; do \
      npx prisma generate --config=prisma.config.$cfg.ts || exit 1; \
    done && \
    cd /app && \
    npm_config_trust_lockfile=true pnpm turbo run build --filter=@atlas/${APP_NAME}...

# Materialize a self-contained copy of the Prisma CLI + adapter for the
# runner stage. Next's standalone output only traces each app's own direct
# runtime deps (import-graph tracing), and never reaches the Prisma CLI
# binary — it's invoked via node_modules/.bin/prisma at container start,
# never imported by app code. `pnpm deploy` is pnpm's own supported
# mechanism for producing a correct, self-contained dependency closure for
# exactly this kind of isolated node-linker setup (already used the same
# way in Dockerfile.api) — deploy @atlas/database itself (small: prisma +
# adapter-pg + bcryptjs + dotenv) to get a working CLI closure.
#
# `pnpm deploy` does NOT honor npm_config_trust_lockfile/--trust-lockfile at
# all (unlike plain `pnpm install`) — it always re-verifies every lockfile
# entry's publish date against the registry with its own dedicated code
# path. Six of these RUN steps (one per app image) run concurrently under
# `docker buildx bake`; without a shared, serialized metadata cache, all six
# hitting registry.npmjs.org for the same packages' metadata at once caused
# a real failure once (ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION after 85
# minutes). `sharing=locked` forces them to take turns instead of
# stampeding the registry together.
#
# `--store-dir=/pnpm/store`, mounting the SAME cache id the `pnpm install`
# step above uses, is required here too — without it, `deploy` falls back to
# its own default store (an unmounted path inside the container, e.g.
# /root/.local/share/pnpm/store), which starts empty on every build. That
# cold store is why better-sqlite3@11.10.0 (pulled in transitively via
# prisma's optional peer dep) rebuilds from source on *every* deploy: its
# install script runs `prebuild-install || node-gyp rebuild --release`,
# prebuild-install fails (no GitHub reachability on an offline builder), and
# node-gyp falls through to fetching node-vXX-headers.tar.gz from
# nodejs.org, which this stage has no path to either — `ENV
# npm_config_nodedir=/usr/local` and the matching line in .npmrc (see above)
# turn out not to prevent this: they're read by `pnpm install`'s own build,
# but `deploy` ignores them for its own separately-run lifecycle scripts.
# Pointing `deploy` at the exact same store the preceding `pnpm install`
# step just populated (built against /usr/local's in-image headers, zero
# network) makes pnpm's content-addressable side-effects cache return that
# already-built binary instead of rebuilding — verified empirically: a cold
# `--store-dir` triggers the node-gyp rebuild, a second deploy reusing that
# same store-dir does not run the install script again at all. No network
# fetch happens either way once the store is warm, which it always is here
# since the install step runs first in this same build.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    --mount=type=cache,id=corepack-cache,target=/root/.cache/node/corepack \
    --mount=type=cache,id=pnpm-metadata,target=/root/.cache/pnpm,sharing=locked \
    npm_config_trust_lockfile=true pnpm --filter=@atlas/database deploy --prod --store-dir=/pnpm/store /prisma-runtime

# ── runner ────────────────────────────────────────────────
FROM ${BASE_IMAGE_REGISTRY}/node:22-bookworm-slim AS runner
ARG APP_NAME=etebar
ARG PRISMA_APP=${APP_NAME}
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV APP_NAME=${APP_NAME}

# Debian mirror host, for builders that cannot reach deb.debian.org — the pve1 box
# gets connection refused on it, the same way it does on Docker Hub. Empty (the
# default) leaves the image's own sources alone, so the laptop and the tavonigas
# server are unaffected. Bookworm keeps its sources in deb822 format under
# sources.list.d/, not in sources.list, so both are rewritten.
ARG APT_MIRROR=
RUN if [ -n "${APT_MIRROR}" ]; then \
      sed -i "s|http://deb.debian.org|${APT_MIRROR}|g" \
        /etc/apt/sources.list.d/debian.sources /etc/apt/sources.list 2>/dev/null || true; \
    fi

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

# Copy just this app's Prisma schema + prisma.config.<app>.ts for
# migrations. `pnpm deploy` copies @atlas/database's entire source tree
# (not just package.json-declared files), so both land together at
# /prisma-runtime already — each config's relative `schema:` path resolves
# against its own location, so they must stay siblings the same way they
# were in packages/core/database.
COPY --from=builder /prisma-runtime/prisma/${PRISMA_APP} ./prisma/${PRISMA_APP}
COPY --from=builder /prisma-runtime/prisma.config.${PRISMA_APP}.ts ./prisma.config.${PRISMA_APP}.ts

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
