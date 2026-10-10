#!/usr/bin/env bash
# Stub for CLAUDE_RUNNER_BIN in the plumbing test cases (card 6,
# docs/smart-org/tasks/chat/PACK.md). Prints canned `claude --output-format
# stream-json` lines and never touches the real binary or its subscription
# quota. The brief sleep gives a second request a window to arrive while this
# one is still "in flight", for the concurrency (409) test case.
set -euo pipefail

sleep 1

cat <<'EOF'
{"type":"system","subtype":"init","session_id":"fake-session-0001","cwd":"/fake","tools":[]}
{"type":"assistant","session_id":"fake-session-0001","message":{"role":"assistant","content":[{"type":"text","text":"hi"}]}}
{"type":"result","subtype":"success","is_error":false,"duration_ms":1234,"duration_api_ms":900,"num_turns":1,"result":"hi","session_id":"fake-session-0001","total_cost_usd":0.0041}
EOF
