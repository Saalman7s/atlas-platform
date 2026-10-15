#!/usr/bin/env bash
# Card 32 — stub for CLAUDE_RUNNER_BIN used by profile-readonly.check.sh.
# Unlike fake-claude.sh (which only cares about canned stream-json OUTPUT),
# this one's whole job is to reveal its own INPUT: every argv it was called
# with, joined with the ASCII unit separator (\x1f, never legal inside any
# flag or prompt text this repo passes) on one line prefixed `ARGV:`, so the
# check script can assert exactly which flags server.js appended for a given
# CLAUDE_RUNNER_PROFILE — including that adjacent flag/value pairs
# (`--tools Read,Glob,...`) land next to each other, not just "present
# somewhere". Printed to stdout, same channel the real `claude -p … stream-
# json` writes to, since that is what server.js pipes back as the HTTP
# response body.
#
# No network, no quota, no real claude binary — same spirit as fake-claude.sh.
set -euo pipefail

{
  printf 'ARGV:'
  printf '%s\x1f' "$@"
  printf '\n'
}

cat <<'EOF'
{"type":"result","subtype":"success","is_error":false,"result":"ok","session_id":"fake-print-args-0001","total_cost_usd":0}
EOF
