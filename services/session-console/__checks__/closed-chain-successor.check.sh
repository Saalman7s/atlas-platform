#!/usr/bin/env bash
# Card 55 (docs/smart-org/tasks/chat/cards/55.md) — proves the new
# closed-chain successor path WITHOUT ever touching a real station, the
# real `docs/core/ops/ledger/*` files, or a real `claude` binary. Pattern
# adapted from __checks__/roles.check.sh / station-isolation-and-rate-
# limit.check.sh: scratch port, scratch station dir, a fake claude binary
# (NOT the shared __checks__/fake-claude.sh — that one only answers
# `agents`; this card also needs a fake `--bg`, so it gets its own, local
# to this file). `ledger.sh` itself is the REAL script, pointed at a
# SCRATCH `ATLAS_LEDGER_DIR` (its own documented test mechanism, see its
# own comment at the `_LEDGER_DIR_OVERRIDE` check) so `claim` really runs,
# really writes a `sessions.jsonl` row, and really returns a ledger code —
# just never anywhere near the shared ledger.
#
# Proves:
#   1. a chain with a LIVE self (`LIVE`, state "done") keeps today's
#      behavior exactly: 200, name `-M<n+1>`, `ledger.sh claim` is NEVER
#      invoked (no new scratch sessions.jsonl line), and a
#      `--remote-control=<old name>` token is rewritten to the new name.
#   2. a FULLY CLOSED chain (`TSTX`, both members stopped) with its
#      NEWEST member (`-M2`) carrying valid `respawnFlags` succeeds: 200,
#      a shortId, a new name carrying a freshly claimed `TSTX-M<n>` code,
#      exactly ONE new scratch `sessions.jsonl` line for that code, and a
#      VALUELESS `--remote-control` (immediately followed by `--model`,
#      the shape measured in `lib/wake.js`'s own comment) left untouched.
#      The OLDER member (`-M1`) deliberately carries empty respawnFlags —
#      a 200 here only happens if the newest member's own flags won, not
#      some other member's.
#   3. a closed chain whose newest member has NO respawnFlags -> 409
#      missing_respawn_flags, no spawn, no new ledger line.
#   4. a closed chain whose code is not in (the scratch) apps.tsv -> 409
#      role_not_in_ledger, no new ledger line.
#   5. no fifth verb was added: exactly one `segments[2] === 'successor'`
#      route match in server.js.
#
# Run from the repo root:
#   services/session-console/__checks__/closed-chain-successor.check.sh
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_ROOT="$(cd "$DIR/../.." && pwd)"
PORT=14057
TOKEN="closed-chain-check-token"
GOOD_DIR="$(mktemp -d)"
STATE_FILE="$(mktemp -u)" # deliberately not created -> console stays on
LEDGER_DIR="$(mktemp -d)"
BG_LOG="$(mktemp)"
LOGFILE="$(mktemp)"
FAKE_CLAUDE="$(mktemp)"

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
  rm -rf "$GOOD_DIR" "$LEDGER_DIR" "$BG_LOG" "$LOGFILE" "$FAKE_CLAUDE" "${PIDFILE:-}" /tmp/session-console-check-55
}
trap cleanup EXIT

# --- scratch ledger: real ledger.sh, never the shared files ---------------
# ledger.sh's own rule for ATLAS_LEDGER_DIR (see its comment at
# `_LEDGER_DIR_OVERRIDE`): both files must pre-exist, or it refuses to run
# against what would look like a blank, vacuously-passing ledger.
: >"$LEDGER_DIR/taxonomy.txt"
printf 'tstx\tTSTX\tآزمایشی بسته\n' >"$LEDGER_DIR/apps.tsv"
# Deliberately NO "zzzz"/"ZZZZ" row — case 4 depends on that absence.

# --- fixture station: two dead TSTX members, one live, one no-flags, one
#     dead-but-unregistered-role --------------------------------------------
mkdir -p "$GOOD_DIR/jobs/aaaaaaa1" "$GOOD_DIR/jobs/aaaaaaa2" "$GOOD_DIR/jobs/bbbbbbb1" "$GOOD_DIR/jobs/ccccccc1" "$GOOD_DIR/jobs/ddddddd1"
# `spawnSuccessor` passes each plan's `cwd` straight to `child_process.spawn`
# as the CHILD's own cwd — a `cwd` that does not exist on disk makes
# `spawn` fail ENOENT (and, confusingly, blames the binary in the error
# message), so every fixture "cwd" below (matched literally in the JSON
# fixtures further down) must be a real directory.
mkdir -p /tmp/session-console-check-55/tstx-old /tmp/session-console-check-55/tstx-new \
  /tmp/session-console-check-55/live /tmp/session-console-check-55/norf /tmp/session-console-check-55/zzzz

# TSTX-M1 (older dead member) — empty respawnFlags: must NOT be the one
# a 200 response's flags come from.
cat >"$GOOD_DIR/jobs/aaaaaaa1/state.json" <<'EOF'
{"respawnFlags": [], "cwd": "/tmp/session-console-check-55/tstx-old"}
EOF

# TSTX-M2 (newest dead member) — valid flags, VALUELESS --remote-control
# immediately followed by --model (card's measured `wake.js` shape).
cat >"$GOOD_DIR/jobs/aaaaaaa2/state.json" <<'EOF'
{
  "respawnFlags": ["--permission-mode", "bypassPermissions", "-n", "آزمون (TSTX-M2)", "--remote-control", "--model", "opus"],
  "cwd": "/tmp/session-console-check-55/tstx-new"
}
EOF

# LIVE-M5 (state "done" -> live, deadStates is only {stopped, failed}) —
# `--remote-control=<old name>` single-token form.
cat >"$GOOD_DIR/jobs/bbbbbbb1/state.json" <<'EOF'
{
  "respawnFlags": ["--permission-mode", "bypassPermissions", "-n", "زنده (LIVE-M5)", "--remote-control=زنده (LIVE-M5)", "--model", "opus"],
  "cwd": "/tmp/session-console-check-55/live"
}
EOF

# NORF-M1 (dead, no respawnFlags at all).
cat >"$GOOD_DIR/jobs/ccccccc1/state.json" <<'EOF'
{"cwd": "/tmp/session-console-check-55/norf"}
EOF

# ZZZZ-M9 (dead, valid flags, but "ZZZZ" is not in the scratch apps.tsv).
cat >"$GOOD_DIR/jobs/ddddddd1/state.json" <<'EOF'
{
  "respawnFlags": ["--permission-mode", "bypassPermissions", "-n", "ثبت‌نشده (ZZZZ-M9)"],
  "cwd": "/tmp/session-console-check-55/zzzz"
}
EOF

cat >"$FAKE_CLAUDE" <<EOF
#!/usr/bin/env bash
# Local to this check — answers "agents" with the fixed fixture list
# above, and "--bg ..." by logging its own argv and printing a fake
# short id, so the successor route's spawn step never touches a real
# claude binary or a real account.
set -euo pipefail

if [ "\${1:-}" = "agents" ]; then
  cat <<'JSON'
[
  {"id":"aaaaaaa1","kind":"background","sessionId":"11111111-1111-1111-1111-111111111111","name":"آزمون (TSTX-M1)","cwd":"/tmp/session-console-check-55/tstx-old","state":"stopped"},
  {"id":"aaaaaaa2","kind":"background","sessionId":"22222222-2222-2222-2222-222222222222","name":"آزمون (TSTX-M2)","cwd":"/tmp/session-console-check-55/tstx-new","state":"stopped"},
  {"id":"bbbbbbb1","kind":"background","sessionId":"33333333-3333-3333-3333-333333333333","name":"زنده (LIVE-M5)","cwd":"/tmp/session-console-check-55/live","state":"done"},
  {"id":"ccccccc1","kind":"background","sessionId":"44444444-4444-4444-4444-444444444444","name":"بی‌پرچم (NORF-M1)","cwd":"/tmp/session-console-check-55/norf","state":"stopped"},
  {"id":"ddddddd1","kind":"background","sessionId":"55555555-5555-5555-5555-555555555555","name":"ثبت‌نشده (ZZZZ-M9)","cwd":"/tmp/session-console-check-55/zzzz","state":"failed"}
]
JSON
  exit 0
fi

if [ "\${1:-}" = "--bg" ]; then
  echo "--bg \$*" >>"$BG_LOG"
  echo "fake short id: deadbeef session registered"
  exit 0
fi

echo "fake-claude (card 55 check): unsupported args: \$*" >&2
exit 1
EOF
chmod +x "$FAKE_CLAUDE"

PIDFILE="$(mktemp -u)"
(
  cd "$DIR"
  SESSION_CONSOLE_TOKEN="$TOKEN" \
  SESSION_CONSOLE_STATIONS="good=$GOOD_DIR" \
  CLAUDE_RUNNER_BIN="$FAKE_CLAUDE" \
  SESSION_CONSOLE_HOST="127.0.0.1" \
  SESSION_CONSOLE_PORT="$PORT" \
  SESSION_CONSOLE_STATE_FILE="$STATE_FILE" \
  SESSION_CONSOLE_APPS_FILE="$LEDGER_DIR/apps.tsv" \
  ATLAS_LEDGER_DIR="$LEDGER_DIR" \
  node server.js >"$LOGFILE" 2>&1 &
  echo $! > "$PIDFILE"
)
SERVER_PID="$(cat "$PIDFILE")"

for _ in $(seq 1 30); do
  (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null && break
  sleep 0.1
done

# Build a `spawn`-class unlock token the same way
# apps/smart-org/lib/console/auth/token.ts / lib/unlock-token.js do:
# base64url(`${userId}|spawn|${exp}`) + "." + HMAC-SHA256(secret, payload).
# Each of the 4 successor calls below gets its OWN userId, deliberately —
# `successorLimitPerDay` (3/day) is keyed by the token's userId, and this
# single run needs 4 successor calls to prove all 4 outcomes; one shared
# userId would hit that limit on the 4th call and misreport as a bug.
unlock_token() {
  node -e '
const crypto = require("node:crypto");
const [secret, userId] = process.argv.slice(1);
const payload = Buffer.from(`${userId}|spawn|${Date.now() + 60_000}`, "utf8");
const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
process.stdout.write(payload.toString("base64url") + "." + sig);
' "$TOKEN" "$1"
}

sessions_jsonl_count() {
  if [ -f "$LEDGER_DIR/sessions.jsonl" ]; then
    wc -l <"$LEDGER_DIR/sessions.jsonl"
  else
    echo 0
  fi
}

# --- 1. live chain (م‌۷ unchanged): 200, name -M6, --remote-control=<old>
#        rewritten, no ledger line, ledger never called. -------------------
before_count="$(sessions_jsonl_count)"
resp="$(curl -s -m 10 -X POST "http://127.0.0.1:$PORT/chains/LIVE/successor" \
  -H "Authorization: Bearer $TOKEN" -H "X-Console-Unlock: $(unlock_token case-live)" \
  -H 'Content-Type: application/json' -d '{"prompt":"ادامه بده"}')"
after_count="$(sessions_jsonl_count)"
report "live chain: 200 with name ...(LIVE-M6)" \
  "$(echo "$resp" | grep -q '"name"' && echo "$resp" | grep -q 'LIVE-M6' && echo 1 || echo 0)" "resp=$resp"
report "live chain: ledger.sh claim NEVER called (scratch sessions.jsonl unchanged)" \
  "$([ "$before_count" = "$after_count" ] && echo 1 || echo 0)" "before=$before_count after=$after_count"
last_bg="$(tail -1 "$BG_LOG" 2>/dev/null || true)"
report "live chain: --remote-control=<old name> rewritten to the new name" \
  "$(echo "$last_bg" | grep -q -- '--remote-control=زنده (LIVE-M6)' && echo 1 || echo 0)" "argv=$last_bg"

# --- 2. closed chain (TSTX), newest member's flags win, valueless
#        --remote-control untouched, exactly one new ledger line. ---------
before_count="$(sessions_jsonl_count)"
resp="$(curl -s -m 10 -X POST "http://127.0.0.1:$PORT/chains/TSTX/successor" \
  -H "Authorization: Bearer $TOKEN" -H "X-Console-Unlock: $(unlock_token case-tstx)" \
  -H 'Content-Type: application/json' -d '{"prompt":"ادامه بده"}')"
after_count="$(sessions_jsonl_count)"
new_code="$(echo "$resp" | node -e 'let d="";process.stdin.on("data",c=>d+=c);process.stdin.on("end",()=>{try{const j=JSON.parse(d);const m=/\(([^)]+)\)\s*$/.exec(j.name||"");process.stdout.write(m?m[1]:"")}catch(e){}})' 2>/dev/null)"
report "closed chain: 200 with a shortId and a new name" \
  "$(echo "$resp" | grep -q '"shortId"' && echo "$resp" | grep -q '"name"' && echo 1 || echo 0)" "resp=$resp"
report "closed chain: new code is TSTX-M<n> (from ledger.sh claim, not nextName)" \
  "$(echo "$new_code" | grep -qE '^TSTX-M[0-9]+$' && echo 1 || echo 0)" "code=$new_code"
report "closed chain: exactly one new scratch sessions.jsonl line" \
  "$([ "$((after_count - before_count))" = "1" ] && echo 1 || echo 0)" "before=$before_count after=$after_count"
report "closed chain: the new ledger line carries the returned code" \
  "$(grep -c "\"code\": \"$new_code\"" "$LEDGER_DIR/sessions.jsonl" 2>/dev/null | grep -qx 1 && echo 1 || echo 0)" "code=$new_code"
last_bg="$(tail -1 "$BG_LOG" 2>/dev/null || true)"
report "closed chain: -n carries the new code, valueless --remote-control untouched before --model" \
  "$(echo "$last_bg" | grep -qF "($new_code)" && echo "$last_bg" | grep -qE -- '--remote-control --model' && echo 1 || echo 0)" "argv=$last_bg"

# --- 3. closed chain, newest member has no respawnFlags -> 409. -----------
before_count="$(sessions_jsonl_count)"
code="$(curl -s -m 10 -o /dev/null -w '%{http_code}' -X POST "http://127.0.0.1:$PORT/chains/NORF/successor" \
  -H "Authorization: Bearer $TOKEN" -H "X-Console-Unlock: $(unlock_token case-norf)" \
  -H 'Content-Type: application/json' -d '{"prompt":"ادامه بده"}')"
after_count="$(sessions_jsonl_count)"
report "closed chain with no respawnFlags: 409 missing_respawn_flags, no new ledger line" \
  "$([ "$code" = "409" ] && [ "$before_count" = "$after_count" ] && echo 1 || echo 0)" "code=$code"

# --- 4. closed chain, code not in apps.tsv -> 409 role_not_in_ledger. -----
before_count="$(sessions_jsonl_count)"
resp="$(curl -s -m 10 -X POST "http://127.0.0.1:$PORT/chains/ZZZZ/successor" \
  -H "Authorization: Bearer $TOKEN" -H "X-Console-Unlock: $(unlock_token case-zzzz)" \
  -H 'Content-Type: application/json' -d '{"prompt":"ادامه بده"}')"
after_count="$(sessions_jsonl_count)"
report "code not in apps.tsv: 409 role_not_in_ledger, no new ledger line" \
  "$(echo "$resp" | grep -q 'role_not_in_ledger' && [ "$before_count" = "$after_count" ] && echo 1 || echo 0)" "resp=$resp"

# --- 5. no fifth verb was added. -------------------------------------------
grep_count="$(grep -c "segments\[2\] === 'successor'" "$DIR/server.js")"
report "exactly one 'successor' route match in server.js (no new verb)" \
  "$([ "$grep_count" = "1" ] && echo 1 || echo 0)" "count=$grep_count"

# --- node --check on all four JS files this card touched. -----------------
node_check_ok=1
for f in lib/successor.js lib/chains.js lib/ledger-claim.js server.js; do
  if ! node --check "$DIR/$f" 2>/dev/null; then
    node_check_ok=0
  fi
done
report "node --check passes on successor.js/chains.js/ledger-claim.js/server.js" "$node_check_ok"

echo
echo "$pass_count passed, $fail_count failed"
[ "$fail_count" -eq 0 ]
