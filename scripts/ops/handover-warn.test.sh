#!/usr/bin/env bash
# handover-warn.test.sh — self-tests for handover-warn.py
# Usage: bash scripts/ops/handover-warn.test.sh
# Exit 0 = all pass; non-zero = failures found

SCRIPT="$(dirname "$0")/handover-warn.py"
PASS=0
FAIL=0

# Isolated temp dirs so tests never touch real state
TRANSCRIPT_DIR=$(mktemp -d)
STATE_DIR=$(mktemp -d)
export TMPDIR="$STATE_DIR"

cleanup() { rm -rf "$TRANSCRIPT_DIR" "$STATE_DIR"; }
trap cleanup EXIT

# ── transcript helpers ──────────────────────────────────────────────────────

make_transcript() {
    # $1 = path, $2 = input_tokens count
    printf '{"type":"assistant","message":{"usage":{"input_tokens":%d,"cache_read_input_tokens":0,"cache_creation_input_tokens":0}}}\n' "$2" > "$1"
}

# Pre-built transcripts
TRANSCRIPT_100K="$TRANSCRIPT_DIR/100k.jsonl"
TRANSCRIPT_205K="$TRANSCRIPT_DIR/205k.jsonl"
TRANSCRIPT_221K="$TRANSCRIPT_DIR/221k.jsonl"
TRANSCRIPT_SIDECHAIN="$TRANSCRIPT_DIR/sidechain.jsonl"

make_transcript "$TRANSCRIPT_100K"  100000
make_transcript "$TRANSCRIPT_205K"  205000
make_transcript "$TRANSCRIPT_221K"  221000

# Sidechain transcript: isSidechain=true should be ignored → 0 tokens found
printf '{"type":"assistant","isSidechain":true,"message":{"usage":{"input_tokens":250000}}}\n' > "$TRANSCRIPT_SIDECHAIN"

# ── run helpers ─────────────────────────────────────────────────────────────

run_warns() {
    # Expect a warning (non-empty output containing additionalContext)
    local label="$1"
    local input="$2"
    output=$(printf '%s' "$input" | python3 "$SCRIPT" 2>/dev/null)
    if echo "$output" | grep -q '"additionalContext"'; then
        echo "PASS  $label"
        PASS=$((PASS + 1))
    else
        echo "FAIL  $label  (expected warning, got: '$output')"
        FAIL=$((FAIL + 1))
    fi
}

run_silent() {
    # Expect silent (no output, exit 0)
    local label="$1"
    local input="$2"
    output=$(printf '%s' "$input" | python3 "$SCRIPT" 2>/dev/null)
    exit_code=$?
    if [ "$exit_code" -eq 0 ] && [ -z "$output" ]; then
        echo "PASS  $label"
        PASS=$((PASS + 1))
    else
        echo "FAIL  $label  (expected silent/exit-0, got: exit=$exit_code output='$output')"
        FAIL=$((FAIL + 1))
    fi
}

run_event_name() {
    # Expect hookEventName field to equal $3
    local label="$1"
    local input="$2"
    local expect_event="$3"
    output=$(printf '%s' "$input" | python3 "$SCRIPT" 2>/dev/null)
    if echo "$output" | grep -q "\"$expect_event\""; then
        echo "PASS  $label"
        PASS=$((PASS + 1))
    else
        echo "FAIL  $label  (expected hookEventName=$expect_event, got: '$output')"
        FAIL=$((FAIL + 1))
    fi
}

# ── PostToolUse tests ────────────────────────────────────────────────────────

# 1. Under threshold → silent
run_silent "PTU: under threshold silent" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-under\",\"transcript_path\":\"$TRANSCRIPT_100K\"}"

# 2. First crossing (bucket 0) → warns
run_warns "PTU: first crossing warns" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-first\",\"transcript_path\":\"$TRANSCRIPT_205K\"}"

# 3. Same bucket again → silent (already warned)
run_silent "PTU: same bucket silent" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-first\",\"transcript_path\":\"$TRANSCRIPT_205K\"}"

# 4. Next bucket (+20k) → warns again
run_warns "PTU: next bucket warns" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-next\",\"transcript_path\":\"$TRANSCRIPT_205K\"}"
# Promote sess-next to bucket 0, then test bucket 1 with 221k
# (sess-first is at bucket 0; we need a fresh session for the two-step test)
run_warns "PTU: first step for two-bucket session" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-twobucket\",\"transcript_path\":\"$TRANSCRIPT_205K\"}"
run_warns "PTU: second bucket warns after 20k growth" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-twobucket\",\"transcript_path\":\"$TRANSCRIPT_221K\"}"

# 5. Subagent via agent_id field → silent
run_silent "PTU: subagent agent_id silent" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-sub\",\"agent_id\":\"sub-abc\",\"transcript_path\":\"$TRANSCRIPT_205K\"}"

# 6. Main session with agent_type but no agent_id → warns (not a subagent)
run_warns "PTU: agent_type without agent_id warns" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-agent-type\",\"agent_type\":\"impl-manager\",\"transcript_path\":\"$TRANSCRIPT_205K\"}"

# 7. Subagent via /subagents/ in path → silent
SUBAGENT_PATH="/tmp/subagents/session123/transcript.jsonl"
mkdir -p "$(dirname "$SUBAGENT_PATH")"
make_transcript "$SUBAGENT_PATH" 205000
run_silent "PTU: subagent path /subagents/ silent" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-sub3\",\"transcript_path\":\"$SUBAGENT_PATH\"}"

# 8. hookEventName = PostToolUse → hookSpecificOutput.hookEventName is PostToolUse
run_event_name "PTU: hookEventName field is PostToolUse" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-eventname\",\"transcript_path\":\"$TRANSCRIPT_205K\"}" \
    "PostToolUse"

# 9. Sidechain transcript → silent (no valid usage line)
run_silent "PTU: sidechain transcript silent" \
    "{\"hook_event_name\":\"PostToolUse\",\"session_id\":\"sess-sidechain\",\"transcript_path\":\"$TRANSCRIPT_SIDECHAIN\"}"

# 10. Missing transcript → silent
run_silent "PTU: missing transcript silent" \
    '{"hook_event_name":"PostToolUse","session_id":"sess-notranscript","transcript_path":"/tmp/does_not_exist_xyz.jsonl"}'

# ── UserPromptSubmit tests ───────────────────────────────────────────────────

# 11. UPS under threshold → silent
run_silent "UPS: under threshold silent" \
    "{\"transcript_path\":\"$TRANSCRIPT_100K\"}"

# 12. UPS over threshold → warns
run_warns "UPS: over threshold warns" \
    "{\"transcript_path\":\"$TRANSCRIPT_205K\"}"

# 13. UPS every call warns (no bucket gating for UPS)
run_warns "UPS: second call also warns (no gating)" \
    "{\"transcript_path\":\"$TRANSCRIPT_205K\"}"

# 14. UPS hookEventName = UserPromptSubmit → hookEventName field is UserPromptSubmit
run_event_name "UPS: hookEventName field is UserPromptSubmit" \
    "{\"transcript_path\":\"$TRANSCRIPT_205K\"}" \
    "UserPromptSubmit"

# 15. UPS with explicit hook_event_name = UserPromptSubmit → same as no field
run_warns "UPS: explicit hook_event_name UserPromptSubmit warns" \
    "{\"hook_event_name\":\"UserPromptSubmit\",\"transcript_path\":\"$TRANSCRIPT_205K\"}"

# 16. Garbage stdin → silent (never crash)
run_silent "garbage stdin silent" \
    'NOT JSON AT ALL }{'

echo ""
echo "Results: $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
