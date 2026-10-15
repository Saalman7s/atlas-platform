#!/usr/bin/env bash
# Adapted from services/claude-runner/__checks__/busy-release.check.sh's
# PATTERN (card 27's `copy:` line: "الگوی چک shell بی‌شبکه" — a runnable
# shell proof, no test framework, scratch port/config dirs, never touches
# a real station or spends real quota). The SCENARIO is the opposite of
# that file's: claude-runner has a global concurrency-1 `busy` flag and
# that check proves it releases correctly; session-console's card is
# explicit that reads must NOT have that constraint ("بی هم‌زمانی ۱
# (برعکس runner)"), so this file is renamed rather than kept as
# "busy-release" (which would mislead about what it tests) and instead
# proves the two things that ARE this card's `must:` list:
#
#   1. one station's `claude agents` call failing becomes exactly one
#      `{station, error}` row and does not take the other station's rows
#      down with it (card 21's lesson, carried over);
#   2. several /sessions requests fired at once all succeed — none ever
#      sees a 409, unlike claude-runner's single in-flight slot;
#   3. the 60-reads/minute-per-token limit actually engages: the 61st
#      read within the rolling minute gets 429, not a silent pass.
#
# Run from the repo root:
#   services/session-console/__checks__/station-isolation-and-rate-limit.check.sh
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT=14033
TOKEN="station-isolation-check-token"
GOOD_DIR="$(mktemp -d)"
BAD_DIR="$(mktemp -d)"
STATE_FILE="$(mktemp -u)" # deliberately not created -> console stays on
LOGFILE="$(mktemp)"

mkdir -p "$GOOD_DIR/jobs/deadbeef"
cat >"$GOOD_DIR/jobs/deadbeef/state.json" <<'EOF'
{"state":"working","detail":"fixture job for the isolation check","tokens":42}
EOF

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
  rm -rf "$GOOD_DIR" "$BAD_DIR" "$LOGFILE" "${PIDFILE:-}"
}
trap cleanup EXIT

PIDFILE="$(mktemp -u)"
(
  cd "$DIR"
  SESSION_CONSOLE_TOKEN="$TOKEN" \
  SESSION_CONSOLE_STATIONS="good=$GOOD_DIR,bad=$BAD_DIR" \
  CLAUDE_RUNNER_BIN="$DIR/__checks__/fake-claude.sh" \
  FAKE_CLAUDE_FAIL_DIR="$BAD_DIR" \
  SESSION_CONSOLE_HOST="127.0.0.1" \
  SESSION_CONSOLE_PORT="$PORT" \
  SESSION_CONSOLE_STATE_FILE="$STATE_FILE" \
  node server.js >"$LOGFILE" 2>&1 &
  echo $! > "$PIDFILE"
)
SERVER_PID="$(cat "$PIDFILE")"

for _ in $(seq 1 30); do
  (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null && break
  sleep 0.1
done

body="$(curl -s -m 10 "http://127.0.0.1:$PORT/sessions" -H "Authorization: Bearer $TOKEN")"

report \
  "the good station's fixture session is present" \
  "$(echo "$body" | grep -q '"station":"good"' && echo "$body" | grep -q '"id":"deadbeef"' && echo 1 || echo 0)" \
  "body=$body"
report \
  "the good station's row was enriched from state.json (detail/tokens present)" \
  "$(echo "$body" | grep -q 'fixture job for the isolation check' && echo "$body" | grep -q '"tokens":42' && echo 1 || echo 0)" \
  "body=$body"
report \
  "the bad station became exactly one {station, error} row, not a 500" \
  "$(echo "$body" | grep -q '"station":"bad"' && echo "$body" | grep -q '"error"' && echo 1 || echo 0)" \
  "body=$body"

# Concurrency: 5 reads fired together must ALL succeed — none may see 409,
# unlike claude-runner's single in-flight slot.
rm -f /tmp/isolation-check-status-*
for i in 1 2 3 4 5; do
  curl -s -m 10 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/sessions" \
    -H "Authorization: Bearer $TOKEN" >"/tmp/isolation-check-status-$i" &
done
wait
concurrency_ok=1
for i in 1 2 3 4 5; do
  code="$(cat "/tmp/isolation-check-status-$i")"
  if [ "$code" != "200" ]; then
    concurrency_ok=0
  fi
done
report "5 concurrent /sessions requests all got 200, none 409" "$concurrency_ok"
rm -f /tmp/isolation-check-status-*

# Rate limit: 65 sequential reads of /stations within the same minute —
# the 61st+ must be 429. (Separate endpoint from the ones above so this
# loop's own hits don't share a bucket with anything checked before it —
# they do share the token's bucket by design, so run this LAST.)
saw_429=0
for i in $(seq 1 65); do
  code="$(curl -s -m 5 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/stations" -H "Authorization: Bearer $TOKEN")"
  if [ "$code" = "429" ]; then
    saw_429=1
    break
  fi
done
report "the per-token read rate limit (60/min) engages before request 66" "$saw_429"

echo
echo "$pass_count passed, $fail_count failed"
[ "$fail_count" -eq 0 ]
