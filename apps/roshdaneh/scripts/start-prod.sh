#!/usr/bin/env bash
# Start roshdaneh+ in production on 192.168.254.32:3022.
# Kills any stale next-server on port 3022 first to avoid ChunkLoadError.
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

# Kill any stale process listening on 3022.
if ss -ltnp 2>/dev/null | grep -q ':3022'; then
  echo "⚠️  Port 3022 is in use — killing stale process..."
  pkill -f "next-server" 2>/dev/null || true
  sleep 1
fi

if ss -ltnp 2>/dev/null | grep -q ':3022'; then
  echo "❌ Port 3022 still in use. Kill it manually:" >&2
  ss -ltnp | grep 3022 >&2
  exit 1
fi

echo "✅ Port 3022 is free. Starting next start..."
exec env PORT=3022 HOSTNAME=192.168.254.32 npx next start
