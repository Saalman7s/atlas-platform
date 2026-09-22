#!/usr/bin/env bash
# PreToolUse guard: refuse `git add -A` / `git add .` / `git add --all`.
#
# This checkout is shared by several concurrent sessions, and the repo routinely
# carries untracked directories belonging to a session other than yours. Staging
# everything has swept another session's half-finished work into the wrong commit
# here before; the session that lost the work reported it as done and nobody found
# out for days. See docs/core/playbook/PITFALLS.md and PROMPTS.md §4.
#
# Escape hatch: put ATLAS_ALLOW_ADD_ALL in the command (e.g. as a trailing
# `# ATLAS_ALLOW_ADD_ALL`) when you have genuinely checked `git status` and want
# everything. Typing that is the point — it makes the choice deliberate.
cmd=$(jq -r '.tool_input.command // ""')

case "$cmd" in *ATLAS_ALLOW_ADD_ALL*) exit 0 ;; esac

# `git add` must be at a COMMAND position — start of line, or after ; && || | ( or a
# newline. Without this, any command whose text merely mentions "git add -A" is
# blocked: a commit message, a doc heredoc, an echo. That fired on its own commit
# the first time it ran.
CMD_POS='(^|[;&|(]|&&|\|\||[[:space:]]then[[:space:]]|[[:space:]]do[[:space:]])[[:space:]]*'
# ...then -A / --all / a bare `.` or `:/` as the pathspec
if printf '%s\n' "$cmd" | grep -qE "${CMD_POS}git[[:space:]]+add([[:space:]]+-[^[:space:]-]*)*[[:space:]]+(-A\b|--all\b|\.($|[[:space:]])|:/)" \
   || printf '%s\n' "$cmd" | grep -qE "${CMD_POS}git[[:space:]]+add[[:space:]]+(-A|--all)\b"; then
  jq -n --arg c "$cmd" '{
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: ("`git add` with -A / --all / . is blocked in this repo: the checkout is shared with other concurrent sessions and untracked files at the repo root usually belong to one of them. Stage explicit paths instead — the ones your card owns — and run `git status` first to confirm nothing else is staged. Blocked command: " + $c + "  (See docs/core/playbook/PITFALLS.md. If you have checked git status and really want everything, append `# ATLAS_ALLOW_ADD_ALL` to the command.)")
    }
  }'
  exit 0
fi
exit 0
