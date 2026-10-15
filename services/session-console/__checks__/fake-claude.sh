#!/usr/bin/env bash
# Stub for CLAUDE_RUNNER_BIN in the plumbing checks (card 27's `copy:` line
# names services/claude-runner/__checks__/fake-claude.sh as the pattern).
# Responds to `agents --json --all` only — the one subcommand
# lib/claude-cli.js ever calls. Never touches the real binary, a real
# account, or any quota.
#
# Doubles as the "one bad station" stub for the isolation check: if
# FAKE_CLAUDE_FAIL_DIR is set and equals the CLAUDE_CONFIG_DIR the server
# asserted on this child's own env (see lib/claude-cli.js), it exits 1
# with a message on stderr instead of printing the canned JSON — letting
# one check script exercise both the "station answers normally" and the
# "station's claude call fails" paths with a single fake binary, the same
# way the real server would see a real failure (non-zero exit, no valid
# JSON on stdout).
set -euo pipefail

if [ "${FAKE_CLAUDE_FAIL_DIR:-}" != "" ] && [ "${CLAUDE_CONFIG_DIR:-}" = "$FAKE_CLAUDE_FAIL_DIR" ]; then
  echo "fake-claude: simulated station failure for $CLAUDE_CONFIG_DIR" >&2
  exit 1
fi

if [ "${1:-}" = "agents" ]; then
  cat <<'EOF'
[
  {"pid":111,"cwd":"/tmp/fake","kind":"interactive","startedAt":1000,"sessionId":"11111111-1111-1111-1111-111111111111","name":"fake interactive session","status":"idle"},
  {"id":"deadbeef","cwd":"/tmp/fake","kind":"background","startedAt":2000,"sessionId":"22222222-2222-2222-2222-222222222222","name":"fake — probe (FAKE-M1)","status":"idle","state":"working"}
]
EOF
  exit 0
fi

echo "fake-claude.sh: unsupported args: $*" >&2
exit 1
