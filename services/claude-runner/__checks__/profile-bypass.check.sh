#!/usr/bin/env bash
# Card 58 — proof that the `bypass` runner profile (DESIGN-PERUSER.md §۱/§۳,
# PACK.md decision ۲۰/۲۰-الف, SMO-M22 question ۱ ⇒ option ۱) gives `claude`
# exactly the flags the card specifies, that the `owner` profile stays byte-
# for-byte unchanged, and that every one of the profile's required-env/file
# guards really does refuse to start rather than start-and-guess. No
# network, no quota, no real `claude` binary — same spirit as
# profile-readonly.check.sh elsewhere in this directory.
#
# Run from the repo root (or anywhere):
#   services/claude-runner/__checks__/profile-bypass.check.sh
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FAKE_BIN="$DIR/__checks__/fake-claude-print-args.sh"
TOKEN="profile-bypass-check-token"
PORT=14058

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

ALL_PIDS=()
ALL_TMP=()
cleanup() {
  for pid in "${ALL_PIDS[@]:-}"; do
    [ -n "$pid" ] && kill "$pid" 2>/dev/null
  done
  for tmp in "${ALL_TMP[@]:-}"; do
    [ -n "$tmp" ] && rm -rf "$tmp"
  done
}
trap cleanup EXIT

wait_for_port() {
  local port="$1"
  for _ in $(seq 1 30); do
    (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null && { exec 3>&- 3<&-; return 0; }
    sleep 0.1
  done
  return 1
}

wait_for_port_free() {
  local port="$1"
  for _ in $(seq 1 30); do
    if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then
      exec 3>&- 3<&-
      sleep 0.1
    else
      return 0
    fi
  done
  return 1
}

# Starts a scratch instance on the one shared scratch $PORT, from source
# directory $1, with the extra env that follows. $1 is the real $DIR for
# every case except the "instructions file missing" one, which passes a
# throwaway copy of the four plain node:*-only files server.js actually
# requires (verified above: none of them reach outside that set) with
# route-one-instructions.md deliberately left out of the copy — this never
# deletes/moves/truncates the real, tracked file, which a live bypass
# station may read at its own next restart. Always a throwaway
# CLAUDE_CONFIG_DIR, never a real one, never a real claude binary. Returns
# via globals SERVER_PID/LOGFILE.
start_instance() {
  local src="$1"
  shift
  local config_dir
  config_dir="$(mktemp -d)"
  ALL_TMP+=("$config_dir")
  LOGFILE="$(mktemp)"
  ALL_TMP+=("$LOGFILE")

  (
    cd "$src"
    env "$@" \
      CLAUDE_RUNNER_BIN="$FAKE_BIN" \
      CLAUDE_RUNNER_TOKEN="$TOKEN" \
      CLAUDE_RUNNER_PORT="$PORT" \
      CLAUDE_RUNNER_HOST="127.0.0.1" \
      CLAUDE_CONFIG_DIR="$config_dir" \
      node server.js >"$LOGFILE" 2>&1 &
    echo $! > "$config_dir/pid"
  )
  SERVER_PID="$(cat "$config_dir/pid")"
  ALL_PIDS+=("$SERVER_PID")
}

stop_instance() {
  kill "$SERVER_PID" 2>/dev/null
  wait_for_port_free "$PORT" || echo "  (warning: port $PORT did not free up in time)"
}

run_request() {
  curl -sN -m 10 -X POST "http://127.0.0.1:$PORT/run" \
    -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
    -d '{"prompt":"check prompt"}'
}

argv_of() {
  # Same convention as profile-readonly.check.sh: '|' stands in for the
  # fake binary's \x1f argv separator.
  grep -o 'ARGV:.*' | sed 's/\x1f/|/g'
}

# Scratch SRC dir without route-one-instructions.md, for row 4 below.
NO_INSTRUCTIONS_SRC="$(mktemp -d)"
ALL_TMP+=("$NO_INSTRUCTIONS_SRC")
cp "$DIR/server.js" "$DIR/config.js" "$DIR/env-loader.js" "$DIR/profiles.js" "$NO_INSTRUCTIONS_SRC/"

VALID_CWD="$(mktemp -d)"
ALL_TMP+=("$VALID_CWD")

echo "=== row 1 — CLAUDE_RUNNER_CWD missing ⇒ refuses to start ==="
start_instance "$DIR" CLAUDE_RUNNER_PROFILE=bypass CLAUDE_RUNNER_EGRESS_GUARDED=yes
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  report "bypass WITHOUT CLAUDE_RUNNER_CWD refuses to start" 0 "process is still running"
  stop_instance
else
  log="$(cat "$LOGFILE")"
  case "$log" in
    *CLAUDE_RUNNER_CWD*) report "bypass WITHOUT CLAUDE_RUNNER_CWD refuses to start" 1 "log: $log" ;;
    *) report "bypass WITHOUT CLAUDE_RUNNER_CWD refuses to start" 0 "exited, but not with the expected message: $log" ;;
  esac
fi

echo
echo "=== row 2 — CLAUDE_RUNNER_CWD does not exist ⇒ refuses to start (improvement: card's 4th guard, not in its required test list) ==="
start_instance "$DIR" CLAUDE_RUNNER_PROFILE=bypass CLAUDE_RUNNER_EGRESS_GUARDED=yes CLAUDE_RUNNER_CWD=/nonexistent/path/for/check
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  report "bypass with nonexistent CLAUDE_RUNNER_CWD refuses to start" 0 "process is still running"
  stop_instance
else
  log="$(cat "$LOGFILE")"
  case "$log" in
    *'does not exist'*) report "bypass with nonexistent CLAUDE_RUNNER_CWD refuses to start" 1 "log: $log" ;;
    *) report "bypass with nonexistent CLAUDE_RUNNER_CWD refuses to start" 0 "log: $log" ;;
  esac
fi

echo
echo "=== row 3 — CLAUDE_RUNNER_CWD under /home/saeed ⇒ refuses to start ==="
start_instance "$DIR" CLAUDE_RUNNER_PROFILE=bypass CLAUDE_RUNNER_EGRESS_GUARDED=yes CLAUDE_RUNNER_CWD=/home/saeed/projects
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  report "bypass with CLAUDE_RUNNER_CWD under /home/saeed refuses to start" 0 "process is still running"
  stop_instance
else
  log="$(cat "$LOGFILE")"
  case "$log" in
    *'/home/saeed'*) report "bypass with CLAUDE_RUNNER_CWD under /home/saeed refuses to start" 1 "log: $log" ;;
    *) report "bypass with CLAUDE_RUNNER_CWD under /home/saeed refuses to start" 0 "log: $log" ;;
  esac
fi

echo
echo "=== row 4 — CLAUDE_RUNNER_EGRESS_GUARDED missing ⇒ refuses to start ==="
start_instance "$DIR" CLAUDE_RUNNER_PROFILE=bypass CLAUDE_RUNNER_CWD="$VALID_CWD"
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  report "bypass WITHOUT CLAUDE_RUNNER_EGRESS_GUARDED refuses to start" 0 "process is still running"
  stop_instance
else
  log="$(cat "$LOGFILE")"
  case "$log" in
    *CLAUDE_RUNNER_EGRESS_GUARDED*) report "bypass WITHOUT CLAUDE_RUNNER_EGRESS_GUARDED refuses to start" 1 "log: $log" ;;
    *) report "bypass WITHOUT CLAUDE_RUNNER_EGRESS_GUARDED refuses to start" 0 "exited, but not with the expected message: $log" ;;
  esac
fi

echo
echo "=== row 5 — route-one-instructions.md missing ⇒ refuses to start ==="
start_instance "$NO_INSTRUCTIONS_SRC" CLAUDE_RUNNER_PROFILE=bypass CLAUDE_RUNNER_EGRESS_GUARDED=yes CLAUDE_RUNNER_CWD="$VALID_CWD"
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  report "bypass with route-one-instructions.md missing refuses to start" 0 "process is still running"
  stop_instance
else
  log="$(cat "$LOGFILE")"
  case "$log" in
    *route-one-instructions.md*) report "bypass with route-one-instructions.md missing refuses to start" 1 "log: $log" ;;
    *) report "bypass with route-one-instructions.md missing refuses to start" 0 "log: $log" ;;
  esac
fi

echo
echo "=== row 6 — unknown CLAUDE_RUNNER_PROFILE=bypassx ⇒ refuses to start ==="
start_instance "$DIR" CLAUDE_RUNNER_PROFILE=bypassx
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  report "CLAUDE_RUNNER_PROFILE=bypassx refuses to start" 0 "process is still running"
  stop_instance
else
  log="$(cat "$LOGFILE")"
  case "$log" in
    *'CLAUDE_RUNNER_PROFILE="bypassx"'*) report "CLAUDE_RUNNER_PROFILE=bypassx refuses to start, with a message naming the bad value" 1 "log: $log" ;;
    *) report "CLAUDE_RUNNER_PROFILE=bypassx refuses to start, with a message naming the bad value" 0 "log: $log" ;;
  esac
fi

echo
echo "=== row 7 — valid bypass ⇒ listens, argv carries exactly the specified flags ==="
start_instance "$DIR" CLAUDE_RUNNER_PROFILE=bypass CLAUDE_RUNNER_EGRESS_GUARDED=yes CLAUDE_RUNNER_CWD="$VALID_CWD"
if wait_for_port "$PORT"; then
  body="$(run_request)"
  argv="$(printf '%s' "$body" | argv_of)"
  echo "bypass argv: $argv"
  ok=1
  for expect in '--permission-mode|bypassPermissions' '--permission-prompts|none' \
    "--add-dir|$(cd "$VALID_CWD" && pwd)" '--strict-mcp-config'; do
    case "$argv" in
      *"$expect"*) ;;
      *) ok=0; echo "  missing: $expect" ;;
    esac
  done
  case "$argv" in
    *'--append-system-prompt|'*)
      after="${argv#*--append-system-prompt|}"
      prompt_field="${after%%|*}"
      if [ -z "$prompt_field" ]; then
        ok=0
        echo "  --append-system-prompt value is empty"
      fi
      ;;
    *)
      ok=0
      echo "  missing: --append-system-prompt"
      ;;
  esac
  report "bypass profile's argv contains every card-specified flag" "$ok" "argv=$argv"
  case "$argv" in
    *'--restricted'*|*'--tools'*)
      report "bypass argv does NOT carry the readonly-only flags (--restricted/--tools)" 0 "argv=$argv" ;;
    *)
      report "bypass argv does NOT carry the readonly-only flags (--restricted/--tools)" 1 ;;
  esac
else
  report "bypass (egress-guarded, valid cwd, instructions present) instance bound its port" 0 "log=$(cat "$LOGFILE")"
  report "bypass profile's argv contains every card-specified flag" 0 "server never started"
  report "bypass argv does NOT carry the readonly-only flags (--restricted/--tools)" 0 "server never started"
fi
stop_instance

echo
echo "=== row 8 — owner profile: argv identical to before this card ==="
start_instance "$DIR" CLAUDE_RUNNER_PROFILE=owner
if wait_for_port "$PORT"; then
  body="$(run_request)"
  argv="$(printf '%s' "$body" | argv_of)"
  echo "owner argv: $argv"
  expected="ARGV:-p|check prompt|--output-format|stream-json|--verbose|--include-partial-messages|--permission-mode|default|"
  report "owner profile's argv is exactly today's (config.js: permissionMode=default, allowedTools=[])" \
    "$([ "$argv" = "$expected" ] && echo 1 || echo 0)" "argv=$argv expected=$expected"
  case "$argv" in
    *'bypassPermissions'*|*'--restricted'*|*'--tools'*|*'--append-system-prompt'*)
      report "owner argv carries none of the bypass/readonly-only flags" 0 "argv=$argv" ;;
    *)
      report "owner argv carries none of the bypass/readonly-only flags" 1 ;;
  esac
else
  report "owner profile's argv is exactly today's (config.js: permissionMode=default, allowedTools=[])" 0 "server never started: $(cat "$LOGFILE")"
  report "owner argv carries none of the bypass/readonly-only flags" 0 "server never started"
fi
stop_instance

echo
echo "$pass_count passed, $fail_count failed"
[ "$fail_count" -eq 0 ]
