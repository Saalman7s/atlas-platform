#!/usr/bin/env bash
# install-agents.sh — make the shared implementation roster available in EVERY repo,
# not just this one, by linking it into ~/.claude/.
#
# The roster is versioned here (one copy, reviewable in git) and linked to user level
# so a manager session in atlas-platform, shaback or aatilis_ops all see the same
# agents. Repo-specific agents stay in their own repo's .claude/agents/ and are not
# linked — impl-metronic only makes sense here, so it is skipped.
#
#   ./scripts/ops/install-agents.sh            # symlink (default — one source of truth)
#   ./scripts/ops/install-agents.sh --copy     # copy instead, if symlinks are not picked up
#   ./scripts/ops/install-agents.sh --status   # show what is linked and whether it is current
#   ./scripts/ops/install-agents.sh --uninstall
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
REPO=$(pwd)
DEST="$HOME/.claude"

# Agents that only make sense in this repo — never linked to user level.
REPO_ONLY="impl-metronic.md"

MODE=link
case "${1:-}" in
  --copy)      MODE=copy ;;
  --status)    MODE=status ;;
  --uninstall) MODE=uninstall ;;
  -h|--help)   sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  "")          ;;
  *) echo "unknown argument: $1" >&2; exit 1 ;;
esac

mkdir -p "$DEST/agents" "$DEST/skills"

shared_agents() {
  for f in "$REPO"/.claude/agents/*.md; do
    b=$(basename "$f")
    case " $REPO_ONLY " in *" $b "*) continue ;; esac
    echo "$f"
  done
}

case "$MODE" in
status)
  echo "shared agents (canonical: $REPO/.claude/agents/)"
  while IFS= read -r src; do
    b=$(basename "$src"); d="$DEST/agents/$b"
    if [ -L "$d" ]; then
      tgt=$(readlink -f "$d")
      [ "$tgt" = "$src" ] && echo "  ✓ $b → symlink, current" || echo "  ! $b → symlink to $tgt (NOT this repo)"
    elif [ -f "$d" ]; then
      cmp -s "$src" "$d" && echo "  ✓ $b → copy, up to date" || echo "  ! $b → copy, STALE (re-run with --copy)"
    else
      echo "  ✗ $b → not installed"
    fi
  done < <(shared_agents)
  echo
  echo "repo-only agents (this repo alone): $REPO_ONLY"
  d="$DEST/skills/impl-worker-contract"
  if [ -L "$d" ] || [ -d "$d" ]; then echo "worker-contract skill: installed"; else echo "worker-contract skill: ✗ not installed"; fi
  exit 0
  ;;
uninstall)
  while IFS= read -r src; do
    b=$(basename "$src")
    [ -e "$DEST/agents/$b" ] || [ -L "$DEST/agents/$b" ] && rm -f "$DEST/agents/$b" && echo "removed $b"
  done < <(shared_agents)
  rm -rf "$DEST/skills/impl-worker-contract" && echo "removed worker-contract skill"
  exit 0
  ;;
esac

n=0
while IFS= read -r src; do
  b=$(basename "$src"); d="$DEST/agents/$b"
  rm -rf "$d"
  if [ "$MODE" = copy ]; then cp "$src" "$d"; else ln -s "$src" "$d"; fi
  n=$((n+1))
done < <(shared_agents)

sk="$REPO/.claude/skills/impl-worker-contract"
rm -rf "$DEST/skills/impl-worker-contract"
if [ "$MODE" = copy ]; then cp -r "$sk" "$DEST/skills/"; else ln -s "$sk" "$DEST/skills/impl-worker-contract"; fi

echo "installed $n shared agent(s) + the worker-contract skill into $DEST ($MODE)"
echo "skipped (this repo only): $REPO_ONLY"
echo
echo "Restart the Claude Code session to pick them up, then check with:"
echo "  $0 --status"
echo
if [ "$MODE" = link ]; then
  echo "These are symlinks into this repo, so editing the files here updates every repo."
  echo "If an agent does not show up in another repo's session, re-run with --copy."
fi
