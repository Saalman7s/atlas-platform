#!/usr/bin/env bash
# Card 21's forced-failure stub for CLAUDE_RUNNER_BIN — reproduces the
# redman incident (1405/07/22) WITHOUT spending any real quota: prints the
# CLI's reconstructed "session limit" message to STDERR (never stdout — the
# measured observation is that this text never reached a stdout `result`
# line) and exits non-zero, same as the real binary did. The exact wording
# is the one quoted in docs/smart-org/tasks/chat/cards/21.md's measured
# note — a RECONSTRUCTION, not a captured real sample (no account was
# actually exhausted while this card ran).
set -euo pipefail

echo "You've hit your session limit · resets 8:50pm (Asia/Tehran)" >&2
exit 1
