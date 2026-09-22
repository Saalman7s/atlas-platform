#!/usr/bin/env bash
# UserPromptSubmit guard: measure this session's context from its own transcript and
# say something ONLY when it matters. Silent below the first threshold, so the hook
# costs nothing on a normal turn.
#
# Why this hook and not a "that file is too big" guard: measured over 154 sessions of
# this repo, 93% of tool results are already under 1k tokens and the largest single
# one ever recorded is 14k. Per-call size is not where the money goes — session
# length is. Sessions in the top decile run 1,500-2,000 requests, each one re-sending
# ~120k of accumulated tool output. See docs/core/ops/TOKEN_ECONOMY.md.
set -euo pipefail
input=$(cat)
transcript=$(printf '%s' "$input" | jq -r '.transcript_path // ""')
[ -n "$transcript" ] && [ -f "$transcript" ] || exit 0

read -r pct ctx <<EOF
$(python3 - "$transcript" <<'PY'
import json, sys
window = 1_000_000
last = 0
try:
    for line in open(sys.argv[1], errors="ignore"):
        try: o = json.loads(line)
        except Exception: continue
        if o.get("type") != "assistant" or o.get("isSidechain"): continue
        m = o.get("message") or {}
        if (m.get("model") or "").startswith("<"): continue
        u = m.get("usage") or {}
        last = (u.get("input_tokens") or 0) + (u.get("cache_read_input_tokens") or 0) \
             + (u.get("cache_creation_input_tokens") or 0)
except Exception:
    pass
print(int(100 * last / window), last)
PY
)
EOF
[ -n "${pct:-}" ] || exit 0

msg=""
if   [ "$pct" -ge 70 ]; then
  msg="⚠ CONTEXT ${pct}% (${ctx} tokens). Past 70% an automatic compact can drop things neither you nor the user will know were dropped. If this is a manager session, run /impl-handoff now and stop — do not start another card. If it is a worker session, finish the card you are on, commit it, report, and end."
elif [ "$pct" -ge 50 ]; then
  msg="⚠ CONTEXT ${pct}% (${ctx} tokens) — the handoff threshold in docs/core/ops/IMPLEMENTATION_MANAGEMENT.md §5. If this is a manager session: dispatch no new cards, run /impl-handoff, and stop. Every exchange from here costs roughly double what it did at the start of the session, for no gain in quality."
else
  exit 0
fi

jq -n --arg m "$msg" '{
  hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: $m }
}'
