#!/usr/bin/env bash
# Adapted from __checks__/station-isolation-and-rate-limit.check.sh's own
# pattern (card 54's `copy:` line): a runnable shell proof, scratch
# port/config dirs/roles file, never touches the real `smart-org-session-
# console` service on 4033 or the real `docs/core/ops/ledger/roles.json`.
# Hermetic fixtures only — this check must stay correct no matter how many
# rows EXC adds to or removes from the real roles file.
#
# Proves this card's `must:`/`pass:` list:
#   1. GET /roles without a token -> 401; with a token -> 200, an array
#      (bad row dropped and counted in `skipped`, `active:false` row
#      dropped and NOT counted).
#   2. POST /roles -> 404 (closed-vocabulary write guard — no write verb
#      was ever added for this route).
#   3. missing/unreadable roles file -> 503 roles_unavailable.
#   4. the 60-reads/minute-per-token bucket engages on `/roles` too.
#
# Run from the repo root:
#   services/session-console/__checks__/roles.check.sh
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT=14054
TOKEN="roles-check-token"
GOOD_DIR="$(mktemp -d)"
BAD_DIR="$(mktemp -d)"
STATE_FILE="$(mktemp -u)" # deliberately not created -> console stays on
ROLES_FILE="$(mktemp -u)"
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
  rm -rf "$GOOD_DIR" "$BAD_DIR" "$LOGFILE" "$ROLES_FILE" "${PIDFILE:-}"
}
trap cleanup EXIT

cat >"$ROLES_FILE" <<EOF
{
  "version": 1,
  "updated": "2026-10-28",
  "unverified": ["SMO"],
  "roles": [
    { "code": "SMO", "kind": "app", "label": "سازمان هوشمند", "station": "good", "cwd": "$GOOD_DIR", "model": "opus", "active": true },
    { "code": "PMO", "kind": "role", "label": "دفتر مدیریت پروژه", "station": "good", "cwd": "$GOOD_DIR", "model": "sonnet", "active": true },
    { "code": "BAD1", "kind": "app", "label": "خراب — ایستگاه نیست", "station": "no-such-station", "cwd": "$GOOD_DIR", "model": "opus", "active": true },
    { "code": "BAD2", "kind": "app", "label": "خراب — مدل نامعتبر", "station": "good", "cwd": "$GOOD_DIR", "model": "not-a-model", "active": true },
    { "code": "OFF1", "kind": "app", "label": "غیرفعال", "station": "good", "cwd": "$GOOD_DIR", "model": "opus", "active": false },
    "garbage-not-an-object"
  ]
}
EOF

PIDFILE="$(mktemp -u)"
(
  cd "$DIR"
  SESSION_CONSOLE_TOKEN="$TOKEN" \
  SESSION_CONSOLE_STATIONS="good=$GOOD_DIR,bad=$BAD_DIR" \
  CLAUDE_RUNNER_BIN="$DIR/__checks__/fake-claude.sh" \
  SESSION_CONSOLE_HOST="127.0.0.1" \
  SESSION_CONSOLE_PORT="$PORT" \
  SESSION_CONSOLE_STATE_FILE="$STATE_FILE" \
  SESSION_CONSOLE_ROLES_FILE="$ROLES_FILE" \
  node server.js >"$LOGFILE" 2>&1 &
  echo $! > "$PIDFILE"
)
SERVER_PID="$(cat "$PIDFILE")"

for _ in $(seq 1 30); do
  (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null && break
  sleep 0.1
done

# 1. No token -> 401.
code="$(curl -s -m 10 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/roles")"
report "GET /roles without a token is 401" "$([ "$code" = "401" ] && echo 1 || echo 0)" "code=$code"

# 2. With token -> 200, SMO (unverified -> verified:false) and PMO
#    (verified:true) present, 3 bad rows skipped, OFF1 absent and not in
#    skipped's count semantics (skipped must be exactly 3, not 4).
body="$(curl -s -m 10 "http://127.0.0.1:$PORT/roles" -H "Authorization: Bearer $TOKEN")"
report \
  "GET /roles with a token is 200 with SMO (verified:false) and PMO (verified:true)" \
  "$(echo "$body" | grep -q '"code":"SMO"' && echo "$body" | grep -q '"verified":false' && echo "$body" | grep -q '"code":"PMO"' && echo "$body" | grep -q '"verified":true' && echo 1 || echo 0)" \
  "body=$body"
report \
  "the 3 malformed rows (bad station, bad model, non-object) are counted in skipped:3, OFF1 is not" \
  "$(echo "$body" | grep -q '"skipped":3' && echo 1 || echo 0)" \
  "body=$body"
report \
  "the active:false row (OFF1) is absent from the array" \
  "$(echo "$body" | grep -q 'OFF1' && echo 0 || echo 1)" \
  "body=$body"

# 3. POST /roles -> 404, and the handler is wired under exactly one GET
#    branch (closed vocabulary — no write verb for this route).
code="$(curl -s -m 10 -o /dev/null -w '%{http_code}' -X POST "http://127.0.0.1:$PORT/roles" -H "Authorization: Bearer $TOKEN")"
report "POST /roles is 404 (no write verb exists for this route)" "$([ "$code" = "404" ] && echo 1 || echo 0)" "code=$code"
grep_count="$(grep -c "segments\[0\] === 'roles'" "$DIR/server.js")"
report "exactly one 'roles' route match in server.js" "$([ "$grep_count" = "1" ] && echo 1 || echo 0)" "count=$grep_count"

# 4. Missing roles file -> 503 roles_unavailable. Swap the file out from
#    under the running server (same technique as a real EXC rewrite would
#    look like, minus the rewrite) and swap it back after.
mv "$ROLES_FILE" "$ROLES_FILE.bak"
code="$(curl -s -m 10 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/roles" -H "Authorization: Bearer $TOKEN")"
body503="$(curl -s -m 10 "http://127.0.0.1:$PORT/roles" -H "Authorization: Bearer $TOKEN")"
mv "$ROLES_FILE.bak" "$ROLES_FILE"
report \
  "a missing roles file is 503 {error: roles_unavailable}" \
  "$([ "$code" = "503" ] && echo "$body503" | grep -q 'roles_unavailable' && echo 1 || echo 0)" \
  "code=$code body=$body503"

# 5. Rate limit: 65 sequential reads of /roles within the same minute —
#    the 61st+ must be 429.
saw_429=0
for i in $(seq 1 65); do
  code="$(curl -s -m 5 -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/roles" -H "Authorization: Bearer $TOKEN")"
  if [ "$code" = "429" ]; then
    saw_429=1
    break
  fi
done
report "the per-token read rate limit (60/min) engages on /roles before request 66" "$saw_429"

echo
echo "$pass_count passed, $fail_count failed"
[ "$fail_count" -eq 0 ]
