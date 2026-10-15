#!/usr/bin/env bash
# services/session-console/scripts/start.sh — card 27's `copy:` line names
# claude-runner/scripts/start-stations.sh as the pattern to carry over: a
# data-driven station list, and "refuse to clobber a running instance
# instead of killing/replacing it". The STATIONS ARRAY itself does not
# apply here — session-console is ONE process on ONE port (4033) that
# reads all three stations through SESSION_CONSOLE_STATIONS (itself
# already data-driven, card 27's `must:`), unlike claude-runner, which is
# three separate processes, one per station/port. So this script starts
# exactly one instance, not a loop — everything else (pidfile, logfile,
# "port already bound -> refuse, don't replace") is carried over as-is.
#
# No systemd, no compose service here — same as claude-runner, deploying
# this (and the nft/WireGuard gate DESIGN.md §۳ T1 requires before this
# may ever answer a real request) is the office-server session's job, not
# this card's.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUNTIME_DIR="$DIR/.runtime"
mkdir -p "$RUNTIME_DIR"

: "${SESSION_CONSOLE_TOKEN:?SESSION_CONSOLE_TOKEN must be set before running this script}"
: "${SESSION_CONSOLE_STATIONS:?SESSION_CONSOLE_STATIONS must be set (key=dir,key=dir,...) before running this script}"
: "${CLAUDE_RUNNER_BIN:=/usr/local/bin/claude}"
: "${SESSION_CONSOLE_HOST:=127.0.0.1}"
: "${SESSION_CONSOLE_PORT:=4033}"

PIDFILE="$RUNTIME_DIR/session-console.pid"
LOGFILE="$RUNTIME_DIR/session-console.log"

port_is_free() {
  ! (exec 3<>"/dev/tcp/$SESSION_CONSOLE_HOST/$SESSION_CONSOLE_PORT") 2>/dev/null
}

if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
  echo "[start] session-console: already running (pid $(cat "$PIDFILE")), leaving it — not restarting" >&2
  exit 0
fi
if ! port_is_free; then
  echo "[start] session-console: $SESSION_CONSOLE_HOST:$SESSION_CONSOLE_PORT is already in use by something else — refusing to start a second listener." >&2
  exit 1
fi

echo "[start] session-console: starting on $SESSION_CONSOLE_HOST:$SESSION_CONSOLE_PORT"
(
  cd "$DIR"
  SESSION_CONSOLE_TOKEN="$SESSION_CONSOLE_TOKEN" \
  SESSION_CONSOLE_STATIONS="$SESSION_CONSOLE_STATIONS" \
  CLAUDE_RUNNER_BIN="$CLAUDE_RUNNER_BIN" \
  SESSION_CONSOLE_HOST="$SESSION_CONSOLE_HOST" \
  SESSION_CONSOLE_PORT="$SESSION_CONSOLE_PORT" \
  ${SESSION_CONSOLE_STATE_FILE:+SESSION_CONSOLE_STATE_FILE="$SESSION_CONSOLE_STATE_FILE"} \
  nohup node server.js >"$LOGFILE" 2>&1 &
  echo $! > "$PIDFILE"
)
sleep 1
if ! kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
  echo "[start] session-console: exited immediately — see $LOGFILE" >&2
  exit 1
fi
echo "[start] session-console: pid $(cat "$PIDFILE"), log $LOGFILE"
