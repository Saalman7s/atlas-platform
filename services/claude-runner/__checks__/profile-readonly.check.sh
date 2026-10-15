#!/usr/bin/env bash
# Card 32 — proof that the `readonly` runner profile (DESIGN.md §۱ decisions
# ۲/۳/۵, §۴ S2/S3) gives `claude` exactly the flags the card specifies, that
# the `owner` profile is byte-for-byte unchanged from before this card, and
# that every one of the profile's required-env guards really does refuse to
# start rather than start-and-guess. No network, no quota, no real `claude`
# binary — same spirit as busy-release.check.sh/fake-claude.sh elsewhere in
# this directory.
#
# Run from the repo root (or anywhere):
#   services/claude-runner/__checks__/profile-readonly.check.sh
set -uo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FAKE_BIN="$DIR/__checks__/fake-claude-print-args.sh"
TOKEN="profile-readonly-check-token"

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

# Starts a scratch instance with the given extra env (array of NAME=VALUE),
# port and config dir; always a throwaway CLAUDE_CONFIG_DIR, never a real
# one, never a real claude binary. Returns via globals SERVER_PID/LOGFILE.
start_instance() {
  local port="$1"
  shift
  local config_dir
  config_dir="$(mktemp -d)"
  ALL_TMP+=("$config_dir")
  LOGFILE="$(mktemp)"
  ALL_TMP+=("$LOGFILE")

  (
    cd "$DIR"
    env "$@" \
      CLAUDE_RUNNER_BIN="$FAKE_BIN" \
      CLAUDE_RUNNER_TOKEN="$TOKEN" \
      CLAUDE_RUNNER_PORT="$port" \
      CLAUDE_RUNNER_HOST="127.0.0.1" \
      CLAUDE_CONFIG_DIR="$config_dir" \
      node server.js >"$LOGFILE" 2>&1 &
    echo $! > "$config_dir/pid"
  )
  SERVER_PID="$(cat "$config_dir/pid")"
  ALL_PIDS+=("$SERVER_PID")
}

run_request() {
  local port="$1"
  curl -sN -m 10 -X POST "http://127.0.0.1:$port/run" \
    -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' \
    -d '{"prompt":"check prompt"}'
}

argv_of() {
  # Pulls the ARGV: line's payload back out of the \x1f-joined body the fake
  # binary printed, as a literal string with '|' standing in for the
  # separator — easier to eyeball and to grep for an exact adjacent pair
  # (e.g. "--tools|Read,Glob,Grep,WebSearch,WebFetch") than raw \x1f bytes.
  grep -o 'ARGV:.*' | sed 's/\x1f/|/g'
}

echo "=== row 1 — readonly profile: exact flags, egress-guard required ==="

# --- 1a: readonly, egress-guarded, valid out-of-home cwd ⇒ expected flags ---
READONLY_CWD="$(mktemp -d)"
ALL_TMP+=("$READONLY_CWD")
start_instance 14101 \
  CLAUDE_RUNNER_PROFILE=readonly \
  CLAUDE_RUNNER_EGRESS_GUARDED=yes \
  CLAUDE_RUNNER_CWD="$READONLY_CWD"
if wait_for_port 14101; then
  body="$(run_request 14101)"
  argv="$(printf '%s' "$body" | argv_of)"
  echo "readonly argv: $argv"
  ok=1
  for expect in '--restricted' '--tools|Read,Glob,Grep,WebSearch,WebFetch' \
    '--permission-mode|default' '--permission-prompts|none' \
    "--add-dir|$(cd "$READONLY_CWD" && pwd)" '--strict-mcp-config'; do
    case "$argv" in
      *"$expect"*) ;;
      *) ok=0; echo "  missing: $expect" ;;
    esac
  done
  report "readonly profile's argv contains every card-specified flag" "$ok" "argv=$argv"
  case "$argv" in
    *'--dangerously-skip-permissions'*)
      report "readonly argv does NOT contain --dangerously-skip-permissions" 0 "argv=$argv"
      ;;
    *)
      report "readonly argv does NOT contain --dangerously-skip-permissions" 1
      ;;
  esac
else
  report "readonly (egress-guarded, valid cwd) instance bound its port" 0 "log=$(cat "$LOGFILE")"
  report "readonly profile's argv contains every card-specified flag" 0 "server never started"
  report "readonly argv does NOT contain --dangerously-skip-permissions" 0 "server never started"
fi
kill "$SERVER_PID" 2>/dev/null

echo
echo "=== row 1 (continued) — CLAUDE_RUNNER_EGRESS_GUARDED missing ⇒ refuses to start ==="

start_instance 14102 CLAUDE_RUNNER_PROFILE=readonly CLAUDE_RUNNER_CWD="$READONLY_CWD"
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  report "readonly WITHOUT CLAUDE_RUNNER_EGRESS_GUARDED refuses to start" 0 "process is still running"
  kill "$SERVER_PID" 2>/dev/null
else
  log="$(cat "$LOGFILE")"
  case "$log" in
    *CLAUDE_RUNNER_EGRESS_GUARDED*) report "readonly WITHOUT CLAUDE_RUNNER_EGRESS_GUARDED refuses to start" 1 "log: $log" ;;
    *) report "readonly WITHOUT CLAUDE_RUNNER_EGRESS_GUARDED refuses to start" 0 "exited, but not with the expected message: $log" ;;
  esac
fi

echo
echo "=== row 2 — owner profile: argv identical to before this card ==="

start_instance 14103 CLAUDE_RUNNER_PROFILE=owner
if wait_for_port 14103; then
  body="$(run_request 14103)"
  argv="$(printf '%s' "$body" | argv_of)"
  echo "owner argv:    $argv"
  expected="ARGV:-p|check prompt|--output-format|stream-json|--verbose|--include-partial-messages|--permission-mode|default|"
  report "owner profile's argv is exactly today's (config.js: permissionMode=default, allowedTools=[])" \
    "$([ "$argv" = "$expected" ] && echo 1 || echo 0)" "argv=$argv expected=$expected"
  case "$argv" in
    *'--restricted'*|*'--tools'*|*'--strict-mcp-config'*)
      report "owner argv carries none of the readonly-only flags" 0 "argv=$argv" ;;
    *)
      report "owner argv carries none of the readonly-only flags" 1 ;;
  esac
else
  report "owner profile's argv is exactly today's (config.js: permissionMode=default, allowedTools=[])" 0 "server never started: $(cat "$LOGFILE")"
  report "owner argv carries none of the readonly-only flags" 0 "server never started"
fi
kill "$SERVER_PID" 2>/dev/null

# Also run explicitly without CLAUDE_RUNNER_PROFILE at all — "owner" is the
# default, not merely one accepted value — and confirm the SAME argv.
start_instance 14104
if wait_for_port 14104; then
  body="$(run_request 14104)"
  argv="$(printf '%s' "$body" | argv_of)"
  expected="ARGV:-p|check prompt|--output-format|stream-json|--verbose|--include-partial-messages|--permission-mode|default|"
  report "CLAUDE_RUNNER_PROFILE unset defaults to owner, same argv" \
    "$([ "$argv" = "$expected" ] && echo 1 || echo 0)" "argv=$argv"
else
  report "CLAUDE_RUNNER_PROFILE unset defaults to owner, same argv" 0 "server never started: $(cat "$LOGFILE")"
fi
kill "$SERVER_PID" 2>/dev/null

echo
echo "=== row 3 — unknown CLAUDE_RUNNER_PROFILE ⇒ exits with a message, never starts ==="

start_instance 14105 CLAUDE_RUNNER_PROFILE=zzz
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  report "CLAUDE_RUNNER_PROFILE=zzz refuses to start" 0 "process is still running"
  kill "$SERVER_PID" 2>/dev/null
else
  log="$(cat "$LOGFILE")"
  case "$log" in
    *'CLAUDE_RUNNER_PROFILE="zzz"'*) report "CLAUDE_RUNNER_PROFILE=zzz refuses to start, with a message naming the bad value" 1 "log: $log" ;;
    *) report "CLAUDE_RUNNER_PROFILE=zzz refuses to start, with a message naming the bad value" 0 "log: $log" ;;
  esac
fi

echo
echo "=== row 4 — readonly with CLAUDE_RUNNER_CWD under /home/saeed ⇒ refuses to start ==="

start_instance 14106 \
  CLAUDE_RUNNER_PROFILE=readonly \
  CLAUDE_RUNNER_EGRESS_GUARDED=yes \
  CLAUDE_RUNNER_CWD=/home/saeed/projects/atlas-platform
sleep 0.5
if kill -0 "$SERVER_PID" 2>/dev/null; then
  report "readonly with CLAUDE_RUNNER_CWD under /home/saeed refuses to start" 0 "process is still running"
  kill "$SERVER_PID" 2>/dev/null
else
  log="$(cat "$LOGFILE")"
  case "$log" in
    *'/home/saeed'*) report "readonly with CLAUDE_RUNNER_CWD under /home/saeed refuses to start" 1 "log: $log" ;;
    *) report "readonly with CLAUDE_RUNNER_CWD under /home/saeed refuses to start" 0 "log: $log" ;;
  esac
fi

echo
echo "$pass_count passed, $fail_count failed"
[ "$fail_count" -eq 0 ]
