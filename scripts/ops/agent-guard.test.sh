#!/usr/bin/env bash
# agent-guard.test.sh — self-tests for agent-guard.py
# Usage: bash scripts/ops/agent-guard.test.sh
# Exit 0 = all pass; non-zero = failures found

SCRIPT="$(dirname "$0")/agent-guard.py"
PASS=0
FAIL=0

run() {
    local label="$1"
    local input="$2"
    local expect_deny="$3"   # "deny" or "allow"

    output=$(echo "$input" | python3 "$SCRIPT" 2>/dev/null)
    exit_code=$?

    if [ "$expect_deny" = "deny" ]; then
        if echo "$output" | grep -q '"permissionDecision"'; then
            echo "PASS  $label"
            PASS=$((PASS + 1))
        else
            echo "FAIL  $label  (expected deny, got: '$output', exit=$exit_code)"
            FAIL=$((FAIL + 1))
        fi
    else
        # expect allow: no output, exit 0
        if [ "$exit_code" -eq 0 ] && [ -z "$output" ]; then
            echo "PASS  $label"
            PASS=$((PASS + 1))
        else
            echo "FAIL  $label  (expected allow/silent, got: '$output', exit=$exit_code)"
            FAIL=$((FAIL + 1))
        fi
    fi
}

# 1. general-purpose ⇒ deny
run "gp explicit deny" \
    '{"tool_name":"Agent","tool_input":{"subagent_type":"general-purpose","prompt":"do something"}}' \
    deny

# 2. empty subagent_type ⇒ deny
run "empty type deny" \
    '{"tool_name":"Agent","tool_input":{"subagent_type":"","prompt":"do something"}}' \
    deny

# 3. "claude" subagent_type ⇒ deny
run "claude type deny" \
    '{"tool_name":"Task","tool_input":{"subagent_type":"claude","prompt":"do something"}}' \
    deny

# 4. escape token in prompt ⇒ allow
run "escape ALLOW_GENERAL_PURPOSE allow" \
    '{"tool_name":"Agent","tool_input":{"subagent_type":"general-purpose","prompt":"ALLOW_GENERAL_PURPOSE: مستند قدیمی"}}' \
    allow

# 5. impl-scout ⇒ allow (named specialist)
run "impl-scout allow" \
    '{"tool_name":"Agent","tool_input":{"subagent_type":"impl-scout","prompt":"does this path exist?"}}' \
    allow

# 6. doc-writer + sonnet + non-legal ⇒ allow
run "doc-writer sonnet non-legal allow" \
    '{"tool_name":"Agent","tool_input":{"subagent_type":"doc-writer","model":"claude-sonnet-5","prompt":"پیش‌نویس گزارش هفتگی"}}' \
    allow

# 7. doc-writer + sonnet + legal marker ⇒ deny
run "doc-writer legal sonnet deny" \
    '{"tool_name":"Agent","tool_input":{"subagent_type":"doc-writer","model":"claude-sonnet-5","prompt":"قرارداد با مشتری"}}' \
    deny

# 8. doc-writer + opus + legal marker ⇒ allow
run "doc-writer legal opus allow" \
    '{"tool_name":"Agent","tool_input":{"subagent_type":"doc-writer","model":"opus","prompt":"قرارداد با مشتری"}}' \
    allow

# 9. non-Agent tool ⇒ ignored (allow)
run "non-Agent tool ignored" \
    '{"tool_name":"Bash","tool_input":{"command":"ls"}}' \
    allow

# 10. garbage stdin ⇒ exit 0 silently
run "garbage stdin exit 0" \
    'NOT JSON AT ALL }{' \
    allow

# 11. doc-writer + LGL marker + sonnet ⇒ deny
run "doc-writer LGL marker sonnet deny" \
    '{"tool_name":"Agent","tool_input":{"subagent_type":"doc-writer","model":"claude-sonnet-5","prompt":"LGL review needed"}}' \
    deny

# 12. doc-writer + legal + ALLOW_SONNET_LEGAL escape ⇒ allow
run "doc-writer legal ALLOW_SONNET_LEGAL escape allow" \
    '{"tool_name":"Agent","tool_input":{"subagent_type":"doc-writer","model":"claude-sonnet-5","prompt":"قرارداد ALLOW_SONNET_LEGAL"}}' \
    allow

echo ""
echo "Results: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
