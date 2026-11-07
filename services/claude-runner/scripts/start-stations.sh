#!/usr/bin/env bash
# services/claude-runner/scripts/start-stations.sh — card 18 ("two stations,
# one code path"). Starts TWO instances of ../server.js in the background,
# one per Claude Code account on this dev LXC, each with its own
# CLAUDE_CONFIG_DIR and CLAUDE_RUNNER_PORT. No systemd, no compose service —
# the card is explicit that this stays plain background processes on this
# LXC (docs/smart-org/features/claude-runner/HANDOFF_TO_OFFICE_SERVER.md
# owns the "does this deploy anywhere" question, not this script).
#
# Refuses to (re)start a station whose port already answers — does not kill
# or replace whatever is listening there. Re-run after killing the old PID
# (see README.md) if you actually want to restart one.
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUNTIME_DIR="$DIR/.runtime"
mkdir -p "$RUNTIME_DIR"

: "${CLAUDE_RUNNER_BIN:=/usr/local/bin/claude}"
: "${CLAUDE_RUNNER_TOKEN:?CLAUDE_RUNNER_TOKEN must be set (the gateway shared secret) before running this script}"

port_is_free() {
  ! (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null
}

start_station() {
  local station="$1" port="$2" config_dir="$3"
  local pidfile="$RUNTIME_DIR/$station.pid"
  local logfile="$RUNTIME_DIR/$station.log"

  if [ -f "$pidfile" ] && kill -0 "$(cat "$pidfile")" 2>/dev/null; then
    echo "[start-stations] $station: already running (pid $(cat "$pidfile")), leaving it — not restarting" >&2
    return 0
  fi
  if ! port_is_free "$port"; then
    echo "[start-stations] $station: port $port is already in use by something else — refusing to start a second listener. Check 'ss -ltnp | grep $port' and stop it first." >&2
    return 1
  fi

  echo "[start-stations] $station: starting on port $port, CLAUDE_CONFIG_DIR=$config_dir"
  # 🔴 Measured: `cd x && VAR=y cmd &` backgrounds a WRAPPING subshell bash
  # forks for the `&&` list, so `$!` ends up one PID off the real `node`
  # process — harmless for `kill -0` (bash reaps the wrapper itself) but
  # wrong for a human later wanting a precise PID. `cd` as its own
  # statement, then the backgrounded command on its own line, avoids the
  # extra fork entirely — verified: `$!` matches `pgrep -f`'s PID exactly.
  (
    cd "$DIR"
    CLAUDE_RUNNER_BIN="$CLAUDE_RUNNER_BIN" \
    CLAUDE_RUNNER_TOKEN="$CLAUDE_RUNNER_TOKEN" \
    CLAUDE_RUNNER_PORT="$port" \
    CLAUDE_CONFIG_DIR="$config_dir" \
    nohup node server.js >"$logfile" 2>&1 &
    echo $! > "$pidfile"
  )
  sleep 1
  if ! kill -0 "$(cat "$pidfile")" 2>/dev/null; then
    echo "[start-stations] $station: exited immediately — see $logfile" >&2
    return 1
  fi
  echo "[start-stations] $station: pid $(cat "$pidfile"), log $logfile"
}

# Card 21 ("keep it data-driven: a list, not a third hard-coded block"):
# one line per station, not one `start_station` call hand-copied per
# account. Adding a FOURTH station later is editing this array, nothing
# else in this file.
STATIONS=(
  "saeed:4030:/home/saeed/.claude"
  "redman:4031:/home/saeed/.claude-redman"
  "zeynali:4032:/home/saeed/.claude-zeynali"
)

# 🔴 Improvement over the original two-call version (which had the exact
# same latent issue, just less visibly): under `set -e`, a plain
# `start_station ...` call that returns 1 (port taken / died immediately)
# would abort this script on the spot — so one bad station silently
# PREVENTED every station listed after it from ever being attempted. `||
# overall_rc=1` keeps going through the whole list and reports failure
# at the end instead.
overall_rc=0
for entry in "${STATIONS[@]}"; do
  IFS=':' read -r station port config_dir <<<"$entry"
  start_station "$station" "$port" "$config_dir" || overall_rc=1
done
exit "$overall_rc"
