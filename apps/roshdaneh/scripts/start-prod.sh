#!/usr/bin/env bash
# Start roshdaneh+ in production on 192.168.254.32:3022.
# Kills only the process listening on port 3022 (not all next-server).
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

# Find the PID listening on port 3022 only.
PID=""
if command -v lsof >/dev/null 2>&1; then
  PID=$(lsof -ti:3022 2>/dev/null | head -1 || true)
fi
if [ -z "$PID" ]; then
  PID=$(ss -ltnp 2>/dev/null | grep ':3022' | sed -n 's/.*pid=\([0-9]\+\).*/\1/p' | head -1 || true)
fi

if [ -n "$PID" ]; then
  echo "⚠️  Port 3022 is in use by PID $PID — stopping it..."
  kill "$PID" 2>/dev/null || true
  for _ in 1 2 3 4 5 6 7 8 9 10; do
    kill -0 "$PID" 2>/dev/null || break
    sleep 0.5
  done
  if kill -0 "$PID" 2>/dev/null; then
    echo "⚠️  PID $PID did not exit; forcing..."
    kill -9 "$PID" 2>/dev/null || true
    sleep 0.5
  fi
fi

if ss -ltnp 2>/dev/null | grep -q ':3022'; then
  echo "❌ Port 3022 still in use. Kill it manually:" >&2
  ss -ltnp | grep 3022 >&2
  exit 1
fi

echo "✅ Port 3022 is free. Starting next start..."
exec env PORT=3022 HOSTNAME=192.168.254.32 npx next start
