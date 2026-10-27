#!/usr/bin/env bash
# Scoped to impl-build / impl-feature / impl-architect via each agent's own
# frontmatter `hooks:` block (Claude Code 2.1.311 supports per-subagent hooks
# there; see docs/core/ops — EXC-M3 card 01 survey). Two jobs, selected by
# hook_event_name:
#
#   PreToolUse  — deny live flows (dev servers, live auth/otp curls, browser
#                 automation). These belong to impl-verify, not a build/feature
#                 worker: see IMPL §3 "browser trap" and the EXC-M3 1405-08-05
#                 SMO measurement (impl-build = 45% of the chain; 80-90% of its
#                 tool calls were Bash loops of pnpm install/prisma, next dev,
#                 curl, sleep, otp/login). impl-architect is exempt from this
#                 block entirely — it decides architecture and may need to
#                 curl docs or read URLs; it never runs app code, so there is
#                 nothing live for it to leak into (EXC-M4 card C).
#   PostToolUse — count tool calls per agent and nudge, per worker contract §8
#                 ("commit at 70% of budget"). Threshold is 80 (then every 10)
#                 for impl-build/impl-feature, 90 (then every 10) for
#                 impl-architect — its two-phase workflow (decide + card list,
#                 then a later run writes card text) tolerates a few more
#                 calls before a phase should wrap up (EXC-M4 card C, 7 runs
#                 averaging 1.1M tokens/run, 65% of it above 150k context).
#                 This never denies; maxTurns stays the only hard stop.
#
# FAIL OPEN: any internal error (bad JSON, missing jq, unwritable tmp dir, ...)
# must never block or crash a worker session — exit 0 silently.
set -eo pipefail
trap 'exit 0' ERR

input=$(cat)

hook_event=$(printf '%s' "$input" | jq -r '.hook_event_name // ""')
tool_name=$(printf '%s' "$input" | jq -r '.tool_name // ""')

# Defense in depth: this script is wired only into impl-build/impl-feature/
# impl-architect frontmatter, but if it is ever reused from settings.json
# (which cannot scope PreToolUse/PostToolUse by agent type) or copied into
# another agent's frontmatter by mistake, do nothing for any other agent
# type. agent_type is absent for the top-level/manager session, which is also
# fine to leave alone.
agent_type=$(printf '%s' "$input" | jq -r '.agent_type // ""')
if [ -n "$agent_type" ] && [ "$agent_type" != "impl-build" ] && [ "$agent_type" != "impl-feature" ] && [ "$agent_type" != "impl-architect" ]; then
  exit 0
fi

deny() {
  # $1 = reason
  jq -n --arg r "$1" '{
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: $r
    }
  }'
  exit 0
}

live_flow_reason() {
  # $1 = what was blocked, for the message
  printf '%s' "Live flows (dev servers, live auth/otp requests, browser automation) belong to impl-verify, not a build/feature worker (worker contract / IMPL §3 'browser trap'; EXC-M3 1405-08-05 SMO measurement: this loop was most of impl-build's cost). Blocked: $1. Finish with tsc/eslint/unit tests (vitest/jest), prisma generate/migrate, and docker compose as needed, commit, and report 'live test deferred to impl-verify' as your acceptance-test line — that is a valid 'done', not a block. If this really must run here, add '# ATLAS_ALLOW_LIVE' to the command (Bash only) after checking with the card owner."
}

case "$hook_event" in
PreToolUse)
  # impl-architect never runs app code and may legitimately curl docs, read
  # URLs, etc. while deciding architecture — the live-flow block below is for
  # impl-build/impl-feature only. Keep this simple: skip the section, not a
  # per-pattern exemption (EXC-M4 card C).
  if [ "$agent_type" = "impl-architect" ]; then
    exit 0
  fi

  case "$tool_name" in
  Bash)
    cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // ""')

    case "$cmd" in *ATLAS_ALLOW_LIVE*) exit 0 ;; esac

    # Command position: start of line/string, or right after ; & | ( or a
    # newline, or after "then "/"do " — same idea as guard-git-add.sh, so a
    # commit message or doc heredoc that merely mentions "next dev" is not
    # treated as actually running it.
    CMD_POS='(^|[;&|(]|&&|\|\||[[:space:]]then[[:space:]]|[[:space:]]do[[:space:]])[[:space:]]*'
    DEV_SERVER='(next[[:space:]]+(dev|start)\b|pnpm([[:space:]]+--filter[[:space:]]+[^[:space:]]+)?[[:space:]]+dev\b|npm[[:space:]]+run[[:space:]]+dev\b|turbo[[:space:]]+dev\b)'

    if printf '%s\n' "$cmd" | grep -qE "${CMD_POS}${DEV_SERVER}"; then
      deny "$(live_flow_reason "dev server command (\`$cmd\`)")"
    fi

    # curl/wget/http(ie) at command position, where the command text also
    # references an otp or login/auth endpoint. Position check alone would
    # miss `curl $(echo ...)`-style indirection, so this is a floor, not a
    # guarantee — but it is the same floor the card asked for.
    LIVE_CLIENT='(curl|wget|http|httpie)\b'
    if printf '%s\n' "$cmd" | grep -qE "${CMD_POS}${LIVE_CLIENT}" \
       && printf '%s\n' "$cmd" | grep -qiE '(/otp\b|otp[/=]|/login\b|/auth/)'; then
      deny "$(live_flow_reason "live auth/otp request (\`$cmd\`)")"
    fi

    exit 0
    ;;
  mcp__playwright__*|mcp__claude-in-chrome__*|*browser_*)
    deny "$(live_flow_reason "browser tool \`$tool_name\`")"
    ;;
  *)
    exit 0
    ;;
  esac
  ;;

PostToolUse)
  dir="${ATLAS_WORKER_GUARD_DIR:-${TMPDIR:-/tmp}/atlas-worker-guard}"
  mkdir -p "$dir"

  id=$(printf '%s' "$input" | jq -r '.agent_id // .session_id // "unknown"')
  # Sanitize: this becomes a filename, and the id is attacker/agent-controlled
  # input from JSON — never trust it to be path-safe.
  safe_id=$(printf '%s' "$id" | tr -c 'A-Za-z0-9_.-' '_')
  [ -n "$safe_id" ] || safe_id="unknown"

  counter_file="$dir/${safe_id}.n"
  n=0
  if [ -f "$counter_file" ]; then
    n=$(cat "$counter_file" 2>/dev/null || echo 0)
    case "$n" in ''|*[!0-9]*) n=0 ;; esac
  fi
  n=$((n + 1))
  printf '%s' "$n" > "$counter_file"

  if [ "$agent_type" = "impl-architect" ]; then
    threshold=90
    msg="$n tool calls reached (impl-architect guard, threshold 90). Save what is decided — the card list and any card text already written — to PACK now, then return with your report. Do not start more card text in this run; the rest is a new architect run (IMPLEMENTATION_MANAGEMENT.md §3, two-phase architect). Do not continue past this; the manager will not continue you via SendMessage."
  else
    threshold=80
    msg="$n tool calls reached (worker contract §8). Commit what compiles NOW, then report \`done with deviation\` listing what is left as a new card. Do not continue past this; the manager will not continue you via SendMessage."
  fi

  if [ "$n" -ge "$threshold" ] && [ $(( (n - threshold) % 10 )) -eq 0 ]; then
    jq -n --arg m "$msg" '{
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: $m
      }
    }'
  fi
  exit 0
  ;;

*)
  exit 0
  ;;
esac
