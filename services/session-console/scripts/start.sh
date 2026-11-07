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
# Card 59 adds per-instance pidfile/logfile so that a SECOND instance
# (e.g. for tech01, port 4043) can start alongside the saeed instance
# (port 4033) without the two confusing each other's pidfiles. The key
# is SESSION_CONSOLE_INSTANCE (default "default"), validated against
# ^[a-z][a-z0-9_-]{0,31}$ because its value is embedded in file names.
#
# SESSION_CONSOLE_STATE_FILE is the global kill switch — it is intentionally
# shared across all instances; one `off` shuts every instance down. This
# script passes it through unchanged, as before.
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
: "${SESSION_CONSOLE_INSTANCE:=default}"

# Validate INSTANCE: it ends up in file names — reject anything that would
# produce an ambiguous path, surprise glob expansion, or a misleading name.
if ! [[ "$SESSION_CONSOLE_INSTANCE" =~ ^[a-z][a-z0-9_-]{0,31}$ ]]; then
  echo "[start] SESSION_CONSOLE_INSTANCE='$SESSION_CONSOLE_INSTANCE' is invalid — must match ^[a-z][a-z0-9_-]{0,31}$ (value is embedded in pidfile and logfile names)" >&2
  exit 1
fi

PIDFILE="$RUNTIME_DIR/session-console-$SESSION_CONSOLE_INSTANCE.pid"
LOGFILE="$RUNTIME_DIR/session-console-$SESSION_CONSOLE_INSTANCE.log"

port_is_free() {
  ! (exec 3<>"/dev/tcp/$SESSION_CONSOLE_HOST/$SESSION_CONSOLE_PORT") 2>/dev/null
}

if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
  echo "[start] session-console[$SESSION_CONSOLE_INSTANCE]: already running (pid $(cat "$PIDFILE")), leaving it — not restarting" >&2
  exit 0
fi
if ! port_is_free; then
  echo "[start] session-console[$SESSION_CONSOLE_INSTANCE]: $SESSION_CONSOLE_HOST:$SESSION_CONSOLE_PORT is already in use by something else — refusing to start a second listener." >&2
  exit 1
fi

echo "[start] session-console[$SESSION_CONSOLE_INSTANCE]: starting on $SESSION_CONSOLE_HOST:$SESSION_CONSOLE_PORT"
(
  cd "$DIR"
  # SESSION_CONSOLE_STATE_FILE is intentionally inherited from the calling
  # environment rather than forwarded via a ${VAR:+VAR="$VAR"} prefix.
  # That expansion pattern is syntactically correct only for LITERAL tokens —
  # a result from parameter expansion is not recognized as an env-var prefix
  # by bash and is executed as a command instead, causing "No such file or
  # directory" when STATE_FILE is set. Since env vars passed to bash as
  # command-line assignments (VAR=val bash start.sh) are already exported to
  # child processes, inheritance is the correct and safe mechanism here.
  SESSION_CONSOLE_TOKEN="$SESSION_CONSOLE_TOKEN" \
  SESSION_CONSOLE_STATIONS="$SESSION_CONSOLE_STATIONS" \
  CLAUDE_RUNNER_BIN="$CLAUDE_RUNNER_BIN" \
  SESSION_CONSOLE_HOST="$SESSION_CONSOLE_HOST" \
  SESSION_CONSOLE_PORT="$SESSION_CONSOLE_PORT" \
  nohup node server.js >"$LOGFILE" 2>&1 &
  echo $! > "$PIDFILE"
)
sleep 1
if ! kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then
  echo "[start] session-console[$SESSION_CONSOLE_INSTANCE]: exited immediately — see $LOGFILE" >&2
  exit 1
fi
echo "[start] session-console[$SESSION_CONSOLE_INSTANCE]: pid $(cat "$PIDFILE"), log $LOGFILE"
