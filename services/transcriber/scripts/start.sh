#!/usr/bin/env bash
# services/transcriber/scripts/start.sh — card 19. Starts ONE background
# instance of ../server.js (unlike claude-runner's start-stations.sh, this
# service has exactly one instance — there is one shared concurrency slot,
# not one per account). Same pidfile/log shape and the same "refuse to
# (re)start a port that already answers, never kill or replace whatever is
# listening there" contract as start-stations.sh.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUNTIME_DIR="$DIR/.runtime"
mkdir -p "$RUNTIME_DIR"

: "${TRANSCRIBER_TOKEN:?TRANSCRIBER_TOKEN must be set (the shared secret with the panel) before running this script}"
: "${TRANSCRIBER_PYTHON:=/usr/bin/python3}"
: "${TRANSCRIBER_TOOL_DIR:=/home/saeed/projects/aatilis_ops/tools/transcribe}"
: "${TRANSCRIBER_HOST:=127.0.0.1}"
: "${TRANSCRIBER_PORT:=4036}"

PIDFILE="$RUNTIME_DIR/transcriber.pid"
LOGFILE="$RUNTIME_DIR/transcriber.log"

port_is_free() {
  ! (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null
}

if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
  echo "[transcriber/start] already running (pid $(cat "$PIDFILE")), leaving it — not restarting" >&2
  exit 0
fi
if ! port_is_free "$TRANSCRIBER_PORT"; then
  echo "[transcriber/start] port $TRANSCRIBER_PORT is already in use by something else — refusing to start a second listener. Check ss -ltnp | grep $TRANSCRIBER_PORT and stop it first." >&2
  exit 1
fi

echo "[transcriber/start] starting on $TRANSCRIBER_HOST:$TRANSCRIBER_PORT, TOOL_DIR=$TRANSCRIBER_TOOL_DIR"
(
  cd "$DIR"
  TRANSCRIBER_TOKEN="$TRANSCRIBER_TOKEN" \
  TRANSCRIBER_PYTHON="$TRANSCRIBER_PYTHON" \
  TRANSCRIBER_TOOL_DIR="$TRANSCRIBER_TOOL_DIR" \
  TRANSCRIBER_HOST="$TRANSCRIBER_HOST" \
  TRANSCRIBER_PORT="$TRANSCRIBER_PORT" \
  nohup node server.js >"$LOGFILE" 2>&1 &
  echo $! > "$PIDFILE"
)
sleep 1
if ! kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
  echo "[transcriber/start] exited immediately — see $LOGFILE" >&2
  exit 1
fi
echo "[transcriber/start] pid $(cat "$PIDFILE"), log $LOGFILE"
