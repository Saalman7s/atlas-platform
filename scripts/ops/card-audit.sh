#!/usr/bin/env bash
# card-audit.sh — audit a finished card without trusting the worker's report.
# Checks commit scope, stray staged files, work left uncommitted, untracked
# leftovers that may belong to another session, and a typecheck filtered to the
# card's own paths.
#
#   ./scripts/ops/card-audit.sh --app payroll \
#       --paths 'apps/payroll/app/dashboard/payslips,apps/payroll/i18n' \
#       --commit 83affb40
#
# Background: docs/core/playbook/PITFALLS.md and PROMPTS.md §4 — a `git add -A`
# from one session has swept another session's untracked work into the wrong
# commit here before, and the session that lost the work reported it as done.
#
# Exit 0 = clean. Exit 1 = something needs the manager's attention.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"

APP=""; PATHS=""; COMMIT=""; SKIP_TS=0
while [ $# -gt 0 ]; do
  case "$1" in
    --app)    APP="$2"; shift 2 ;;
    --paths)  PATHS="$2"; shift 2 ;;
    --commit) COMMIT="$2"; shift 2 ;;
    --no-typecheck) SKIP_TS=1; shift ;;
    -h|--help) sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown argument: $1" >&2; exit 1 ;;
  esac
done
[ -n "$PATHS" ] || { echo "--paths is required (the card's owned paths)" >&2; exit 1; }

fail=0
ok()   { printf '  \033[32m✓\033[0m %s\n' "$1"; }
bad()  { printf '  \033[31m✗\033[0m %s\n' "$1"; fail=$((fail+1)); }
warn() { printf '  \033[33m!\033[0m %s\n' "$1"; }

OWNED=$(echo "$PATHS" | tr ',' '\n' | sed 's/^[[:space:]]*//;s#/*$##' | grep -v '^$')

# is $1 inside any owned path?
owned() {
  local f="$1" p
  while IFS= read -r p; do
    case "$f" in "$p"|"$p"/*) return 0 ;; esac
  done <<< "$OWNED"
  return 1
}

echo "owned paths:"
while IFS= read -r p; do echo "    $p"; done <<< "$OWNED"

echo
echo "1. commit scope:"
if [ -n "$COMMIT" ]; then
  if ! git rev-parse --verify --quiet "$COMMIT^{commit}" >/dev/null; then
    bad "$COMMIT is not a commit in this repo — the worker may not have committed at all"
  else
    stray=""; inside=0
    while IFS= read -r f; do
      [ -z "$f" ] && continue
      if owned "$f"; then inside=$((inside+1)); else stray="$stray$f"$'\n'; fi
    done < <(git show --pretty=format: --name-only "$COMMIT")
    subj=$(git log -1 --format='%s' "$COMMIT")
    ok "$(git rev-parse --short "$COMMIT") — $subj"
    if [ -n "$stray" ]; then
      bad "$(echo "$stray" | grep -c .) file(s) in this commit are OUTSIDE the card's paths:"
      echo "$stray" | grep . | sed 's/^/        /'
      warn "another session's work may have been swept in — check before it is pushed"
    else
      ok "all $inside changed file(s) are inside the card's paths"
    fi
  fi
else
  warn "no --commit given; skipping commit-scope check (pass the hash from the worker's report)"
fi

echo
echo "2. index and working tree:"
staged_out=""; dirty_in=""; dirty_out=""
while IFS= read -r line; do
  [ -z "$line" ] && continue
  st="${line:0:2}"; f="${line:3}"
  f="${f##*-> }"                     # renames: take the destination
  f="${f%\"}"; f="${f#\"}"
  case "$st" in
    '??') continue ;;
  esac
  if [ "${st:0:1}" != " " ] && [ "${st:0:1}" != "?" ]; then
    owned "$f" || staged_out="$staged_out$f"$'\n'
  fi
  if owned "$f"; then dirty_in="$dirty_in$f"$'\n'; else dirty_out="$dirty_out$f"$'\n'; fi
done < <(git status --porcelain)

if [ -n "$staged_out" ]; then
  bad "staged files outside the card's paths — do not let this be committed:"
  echo "$staged_out" | grep . | sed 's/^/        /'
else
  ok "nothing staged outside the card's paths"
fi

if [ -n "$dirty_in" ]; then
  bad "card work is still UNCOMMITTED inside the card's paths:"
  echo "$dirty_in" | grep . | sed 's/^/        /'
  warn "a worker that reported 'done' with these pending has lost nothing yet — but nobody else knows they exist"
else
  ok "no uncommitted changes inside the card's paths"
fi
[ -n "$dirty_out" ] && warn "$(echo "$dirty_out" | grep -c .) modified file(s) outside the card's paths (likely another session's live work — leave them alone)"

echo
echo "3. untracked files:"
untracked_in=""; untracked_out=0
while IFS= read -r f; do
  [ -z "$f" ] && continue
  if owned "$f"; then untracked_in="$untracked_in$f"$'\n'; else untracked_out=$((untracked_out+1)); fi
done < <(git ls-files --others --exclude-standard)
if [ -n "$untracked_in" ]; then
  bad "untracked files inside the card's paths — new work the worker never committed:"
  echo "$untracked_in" | grep . | sed 's/^/        /'
else
  ok "no untracked files inside the card's paths"
fi
[ "$untracked_out" -gt 0 ] && warn "$untracked_out untracked path(s) elsewhere in the repo — assume they belong to another session; never \`git add -A\`"

echo
echo "4. typecheck:"
if [ "$SKIP_TS" -eq 1 ]; then
  warn "skipped (--no-typecheck)"
elif [ -z "$APP" ]; then
  warn "skipped (pass --app <name> to typecheck)"
else
  if   [ -d "apps/$APP" ];     then wsdir="apps/$APP"
  elif [ -d "services/$APP" ]; then wsdir="services/$APP"
  else bad "no apps/$APP or services/$APP — cannot typecheck"; wsdir=""; fi
  if [ -n "$wsdir" ]; then
    # Run the local tsc binary, not `pnpm exec` — pnpm hits the npm registry first
    # and fails outright when the internal Nexus is unreachable (see the registry
    # note in scripts/README.md), which would otherwise look like "no errors".
    tsc=""
    for c in "$wsdir/node_modules/.bin/tsc" "node_modules/.bin/tsc"; do
      [ -x "$c" ] && { tsc="$(pwd)/$c"; break; }
    done
    if [ -z "$tsc" ]; then
      bad "no local tsc binary found — run pnpm install on the host first"
    else
      echo "    (cd $wsdir && tsc --noEmit)"
      out=$( cd "$wsdir" && "$tsc" --noEmit -p tsconfig.json 2>&1 )
      code=$?
      # tsc reports paths relative to the workspace dir; re-root them on the repo
      mine=$(echo "$out" | grep -E 'error TS[0-9]+' | while IFS= read -r l; do
               f="$wsdir/${l%%(*}"; owned "$f" && echo "$l"; done)
      total=$(echo "$out" | grep -cE 'error TS[0-9]+')
      if [ "$code" -eq 0 ]; then
        ok "clean"
      elif [ "$total" -eq 0 ]; then
        bad "tsc exited $code without reporting a type error — the toolchain itself failed:"
        echo "$out" | tail -5 | sed 's/^/        /'
      elif [ -n "$mine" ]; then
        bad "$(echo "$mine" | grep -c .) error(s) in the card's own paths:"
        echo "$mine" | head -20 | sed 's/^/        /'
      else
        warn "$total pre-existing error(s), none in the card's paths — not this card's problem"
        echo "$out" | grep -E 'error TS' | head -5 | sed 's/^/        /'
      fi
    fi
  fi
fi

echo
if [ "$fail" -eq 0 ]; then
  printf '\033[32mAUDIT CLEAN\033[0m — the card looks as reported.\n'
  echo "  Still verify the acceptance test itself: dispatch impl-verify if it is a live flow."
else
  printf '\033[31mAUDIT FOUND %d PROBLEM(S)\033[0m — resolve before marking the card done in the pack.\n' "$fail"
fi
exit $(( fail > 0 ))
