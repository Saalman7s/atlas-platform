#!/usr/bin/env bash
# Fixture test harness for worker-guard.sh. No test framework dependency —
# each case feeds a JSON fixture on stdin and checks the hook's behavior.
# Run: bash .claude/hooks/worker-guard.test.sh
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOOK="$SCRIPT_DIR/worker-guard.sh"

pass=0
fail=0

# expect_deny NAME JSON
expect_deny() {
  local name="$1" json="$2"
  local out
  out=$(printf '%s' "$json" | "$HOOK")
  if printf '%s' "$out" | jq -e '.hookSpecificOutput.permissionDecision == "deny"' >/dev/null 2>&1; then
    echo "PASS: $name"
    pass=$((pass + 1))
  else
    echo "FAIL: $name (expected deny, got: $out)"
    fail=$((fail + 1))
  fi
}

# expect_allow NAME JSON  (no deny, no stray output)
expect_allow() {
  local name="$1" json="$2"
  local out
  out=$(printf '%s' "$json" | "$HOOK")
  if [ -z "$out" ]; then
    echo "PASS: $name"
    pass=$((pass + 1))
  else
    echo "FAIL: $name (expected silent allow, got: $out)"
    fail=$((fail + 1))
  fi
}

# expect_context NAME JSON  (PostToolUse additionalContext present)
expect_context() {
  local name="$1" json="$2"
  local out
  out=$(printf '%s' "$json" | "$HOOK")
  if printf '%s' "$out" | jq -e '.hookSpecificOutput.additionalContext | length > 0' >/dev/null 2>&1; then
    echo "PASS: $name"
    pass=$((pass + 1))
  else
    echo "FAIL: $name (expected additionalContext, got: $out)"
    fail=$((fail + 1))
  fi
}

# expect_silent_post NAME JSON  (PostToolUse, no additionalContext)
expect_silent_post() {
  local name="$1" json="$2"
  local out
  out=$(printf '%s' "$json" | "$HOOK")
  if [ -z "$out" ]; then
    echo "PASS: $name"
    pass=$((pass + 1))
  else
    echo "FAIL: $name (expected no additionalContext, got: $out)"
    fail=$((fail + 1))
  fi
}

bash_fixture() {
  local cmd="$1"
  bash_fixture_as impl-build "$cmd"
}

bash_fixture_as() {
  local agent="$1" cmd="$2"
  jq -n --arg a "$agent" --arg c "$cmd" '{hook_event_name:"PreToolUse",agent_type:$a,tool_name:"Bash",tool_input:{command:$c}}'
}

# ---- PreToolUse: deny ----
expect_deny "deny: next dev" "$(bash_fixture 'next dev')"
expect_deny "deny: pnpm --filter x dev" "$(bash_fixture 'pnpm --filter web dev')"
expect_deny "deny: curl otp endpoint" "$(bash_fixture 'curl https://example.com/api/otp/verify')"
expect_deny "deny: browser tool (playwright)" \
  '{"hook_event_name":"PreToolUse","agent_type":"impl-build","tool_name":"mcp__playwright__browser_click","tool_input":{}}'
expect_deny "deny: browser tool (claude-in-chrome)" \
  '{"hook_event_name":"PreToolUse","agent_type":"impl-feature","tool_name":"mcp__claude-in-chrome__browser_navigate","tool_input":{}}'
expect_deny "deny: npm run dev" "$(bash_fixture 'npm run dev')"
expect_deny "deny: curl /login path" "$(bash_fixture 'curl -X POST https://api.example.com/auth/login')"

# ---- PreToolUse: allow ----
expect_allow "allow: tsc" "$(bash_fixture 'pnpm tsc --noEmit')"
expect_allow "allow: vitest" "$(bash_fixture 'pnpm vitest run')"
expect_allow "allow: prisma migrate dev" "$(bash_fixture 'pnpm prisma migrate dev --name init')"
expect_allow "allow: docker compose up" "$(bash_fixture 'docker compose up -d')"
expect_allow "allow: commit message merely mentions next dev" \
  "$(bash_fixture 'git commit -m "docs: mention next dev workflow"')"
expect_allow "allow: escape hatch ATLAS_ALLOW_LIVE" "$(bash_fixture 'pnpm dev # ATLAS_ALLOW_LIVE')"
expect_allow "allow: curl to already-running service, non-auth URL" \
  "$(bash_fixture 'curl http://localhost:3000/api/health')"
expect_allow "allow: non impl-build/impl-feature agent_type is left alone" \
  '{"hook_event_name":"PreToolUse","agent_type":"impl-verify","tool_name":"mcp__playwright__browser_click","tool_input":{}}'

# ---- impl-architect: exempt from the live-flow block entirely ----
expect_allow "architect: dev server command not blocked" "$(bash_fixture_as impl-architect 'next dev')"
expect_allow "architect: browser tool not blocked" \
  '{"hook_event_name":"PreToolUse","agent_type":"impl-architect","tool_name":"mcp__playwright__browser_click","tool_input":{}}'
expect_allow "architect: live otp curl not blocked" \
  "$(bash_fixture_as impl-architect 'curl https://example.com/api/otp/verify')"

# ---- PostToolUse: call counter ----
COUNTDIR=$(mktemp -d)
export ATLAS_WORKER_GUARD_DIR="$COUNTDIR"

post_fixture() {
  post_fixture_as impl-build "$1"
}

post_fixture_as() {
  local agent="$1" id="$2"
  jq -n --arg a "$agent" --arg id "$id" '{hook_event_name:"PostToolUse",agent_type:$a,agent_id:$id,tool_name:"Bash"}'
}

echo 78 > "$COUNTDIR/counter-a.n"
expect_silent_post "counter: 79th call is silent" "$(post_fixture counter-a)"

echo 79 > "$COUNTDIR/counter-b.n"
expect_context "counter: 80th call emits context" "$(post_fixture counter-b)"

echo 89 > "$COUNTDIR/counter-c.n"
expect_context "counter: 90th call emits context" "$(post_fixture counter-c)"

echo 84 > "$COUNTDIR/counter-d.n"
expect_silent_post "counter: 85th call is silent" "$(post_fixture counter-d)"

# ---- impl-architect: threshold 90, not 80 ----
echo 79 > "$COUNTDIR/arch-a.n"
expect_silent_post "architect counter: 80th call is silent (not build's threshold)" \
  "$(post_fixture_as impl-architect arch-a)"

echo 88 > "$COUNTDIR/arch-b.n"
expect_silent_post "architect counter: 89th call is silent" "$(post_fixture_as impl-architect arch-b)"

echo 89 > "$COUNTDIR/arch-c.n"
expect_context "architect counter: 90th call emits context" "$(post_fixture_as impl-architect arch-c)"

rm -rf "$COUNTDIR"
unset ATLAS_WORKER_GUARD_DIR

echo "---"
echo "$pass passed, $fail failed"
[ "$fail" -eq 0 ]
