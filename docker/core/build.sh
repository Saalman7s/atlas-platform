#!/bin/sh
# ── Build atlas-core:dev image ────────────────────────────────────────────────
# فقط وقتی package.json یا pnpm-lock.yaml تغییر کرد این رو اجرا کن.
#
#   sh docker/core/build.sh
#
set -e
cd "$(dirname "$0")/../.."

echo "🔨 Building atlas-core:dev ..."
docker build \
  -t atlas-core:dev \
  -f docker/core/Dockerfile \
  .
echo "✅ atlas-core:dev built successfully."
