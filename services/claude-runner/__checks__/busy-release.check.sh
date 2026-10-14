#!/usr/bin/env bash
# Card 21 🔴 "find and fix the false busy after a failed run" — runnable
# proof, no test framework (same spirit as fake-claude.sh/owner-route-
# lock.check.ts's pattern elsewhere in this pack). Starts a SCRATCH
# server.js instance (its own port, its own throwaway CLAUDE_CONFIG_DIR,
# never touching the real saeed/redman/zeynali runners or their ports) with
# CLAUDE_RUNNER_BIN pointed at fake-claude-quota-fail.sh, which fails every
# time — no real quota spent, no real account needed.
#
# Reproduces the redman incident's second symptom directly: request 1 fails
# (as it must — the fake binary always exits 1); request 2, sent immediately
# after request 1's response has fully ended, must NOT see `409 busy` —
# nothing is actually running at that point, same as what Saeed saw on the
# real panel. Also checks request 1's body actually carries the new
# `claude_runner_stderr` synthetic line (proof the stderr-forwarding change
# in server.js really ran), since a request 2 pass that happened to work
# for some OTHER reason (e.g. this check's own bug) would be worthless.
#
# Run from the repo root:
#   services/claude-runner/__checks__/busy-release.check.sh
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT=14099
TOKEN="busy-release-check-token"
CONFIG_DIR="$(mktemp -d)"
LOGFILE="$(mktemp)"

pass_count=0
fail_count=0
report() {
  local label="$1" ok="$2" detail="${3:-}"
  if [ "$ok" = "1" ]; then
    pass_count=$((pass_count + 1))
    echo "PASS — $label"
  else
    fail_count=$((fail_count + 1))
    echo "FAIL — $label${detail:+: $detail}"
  fi
}

cleanup() {
  [ -n "${SERVER_PID:-}" ] && kill "$SERVER_PID" 2>/dev/null
  rm -rf "$CONFIG_DIR" "$LOGFILE"
}
trap cleanup EXIT

(
  cd "$DIR"
  CLAUDE_RUNNER_BIN="$DIR/__checks__/fake-claude-quota-fail.sh" \
  CLAUDE_RUNNER_TOKEN="$TOKEN" \
  CLAUDE_RUNNER_PORT="$PORT" \
  CLAUDE_RUNNER_HOST="127.0.0.1" \
  CLAUDE_CONFIG_DIR="$CONFIG_DIR" \
  node server.js >"$LOGFILE" 2>&1 &
  echo $! > "$CONFIG_DIR/pid"
)
SERVER_PID="$(cat "$CONFIG_DIR/pid")"

# Give the server a moment to bind before the first request.
for _ in $(seq 1 20); do
  (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null && break
  sleep 0.1
done

body1="$(curl -sN -m 10 -X POST "http://127.0.0.1:$PORT/run" \
  -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"prompt":"test"}')"

report \
  "request 1's body carries the synthetic claude_runner_stderr line" \
  "$(echo "$body1" | grep -c '"type":"claude_runner_stderr"' | grep -qx 0 && echo 0 || echo 1)" \
  "body1=$body1"

# Immediately after request 1's response fully ended — nothing is running —
# request 2 must be accepted (200), never the runner's busy 409.
status2="$(curl -sN -m 10 -o /tmp/busy-release-check-body2 -w '%{http_code}' \
  -X POST "http://127.0.0.1:$PORT/run" \
  -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
  -d '{"prompt":"test"}')"

report \
  "request 2, sent right after request 1 ended, is NOT 409 (busy flag released)" \
  "$([ "$status2" != "409" ] && echo 1 || echo 0)" \
  "status2=$status2"
report \
  "request 2 got a real response (200), a fresh run, not a leftover reject" \
  "$([ "$status2" = "200" ] && echo 1 || echo 0)" \
  "status2=$status2"

rm -f /tmp/busy-release-check-body2

echo
echo "$pass_count passed, $fail_count failed"
[ "$fail_count" -eq 0 ]
