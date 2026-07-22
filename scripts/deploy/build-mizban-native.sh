#!/bin/bash
# Build the self-contained, Docker-free mizban deploy package
# (dist/mizban-native/ + dist/mizban-native.zip) for customers who can't run
# Docker (e.g. Windows Home without Hyper-V/WSL2). See
# docs/mizban/deployment/deploy-kit/NATIVE_DEPLOYMENT.md.
#
# Reuses the exact same build steps as docker/prod/Dockerfile — turbo build
# for the Next.js standalone output, then `pnpm deploy` for a self-contained
# @prisma/adapter-pg + @prisma/client-runtime-utils closure (Next's own
# tracing deliberately excludes those, see apps/mizban/next.config.ts) — just
# run directly on the host instead of inside a container image, so no Docker
# is needed to produce it.
#
# No platform-specific handling needed for the customer's Windows machine:
# since the Prisma 7 migration, the generated client uses driver adapters
# (@prisma/adapter-pg) + a WASM query compiler, not a per-platform native
# query engine binary — the same generated client already runs on Linux,
# Windows, wherever. (The old native/windows binaryTargets dance some
# history around this repo alludes to predates that migration and no longer
# applies — verified no .node engine files exist in the generated client
# either way.)
set -e

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$PROJECT_ROOT"

DB_DIR="packages/core/database"
DEPLOY_KIT_NATIVE="docs/mizban/deployment/deploy-kit/native"
OUT="dist/mizban-native"
STAGE="dist/.mizban-native-stage"
PRISMA_RUNTIME="$STAGE/prisma-runtime"

echo "🚀 Building mizban native (no-Docker) deploy package"
echo ""

rm -rf "$OUT" "$STAGE"
mkdir -p "$OUT/app/apps/mizban" "$OUT/db-migrations" "$OUT/scripts" "$PRISMA_RUNTIME"

# ── 1) Regenerate the Prisma client (always fresh, never stale) ────
echo "▶ prisma generate..."
(cd "$DB_DIR" && npx prisma generate --config=prisma.config.mizban.ts)

# ── 2) Build the Next.js standalone output ─────────────────────────
echo "▶ turbo build @atlas/mizban..."
pnpm turbo run build --filter=@atlas/mizban...

# ── 3) Self-contained Prisma CLI/adapter-pg closure (same as Dockerfile) ──
echo "▶ pnpm deploy @atlas/database (adapter-pg/client-runtime-utils closure)..."
npm_config_trust_lockfile=true pnpm --filter=@atlas/database deploy --prod "$PROJECT_ROOT/$PRISMA_RUNTIME"

# ── 4) Assemble app/ ─────────────────────────────────────────────────
cp -r apps/mizban/.next/standalone/. "$OUT/app/"
cp -r apps/mizban/public "$OUT/app/apps/mizban/public"
cp -r apps/mizban/.next/static "$OUT/app/apps/mizban/.next/static"
# Merge (not overwrite) — fills in adapter-pg/client-runtime-utils/prisma
# CLI that Next's own tracing deliberately skips; matches how
# docker/prod/Dockerfile merges the same closure into the runner's node_modules.
cp -r "$PRISMA_RUNTIME/node_modules/." "$OUT/app/node_modules/"
cp "$DB_DIR/prisma/mizban/seed-prod.js" "$OUT/app/apps/mizban/seed-prod.js"

# ── 5) db-migrations — flattened + renumbered, always regenerated fresh
#       from the real source of truth (never hand-copied/stale) ──────
i=1
for d in "$DB_DIR"/prisma/mizban/migrations/*/; do
  [ -f "$d/migration.sql" ] || continue
  name=$(basename "$d")
  num=$(printf "%02d" "$i")
  cp "$d/migration.sql" "$OUT/db-migrations/${num}_${name}.sql"
  i=$((i + 1))
done

# ── 6) scripts + env example — single source of truth is deploy-kit/native ──
cp "$DEPLOY_KIT_NATIVE"/scripts/*.ps1 "$OUT/scripts/"
cp "$DEPLOY_KIT_NATIVE/.env.mizban-native.example" "$OUT/.env.mizban-native.example"

# ── 7) zip for hand-off ──────────────────────────────────────────────
echo "▶ zipping..."
rm -f dist/mizban-native.zip
(cd dist && zip -rq mizban-native.zip mizban-native)

rm -rf "$STAGE"

echo ""
echo "✅ Done"
du -sh "$OUT" dist/mizban-native.zip
