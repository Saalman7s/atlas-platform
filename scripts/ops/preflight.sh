#!/usr/bin/env bash
# preflight.sh — mechanise the pre-dispatch checklist from
# docs/core/playbook/PROMPTS.md §7, so a manager session does not have to grep the
# repo itself. Verifies that every path, export and port a card names is real.
#
#   ./scripts/ops/preflight.sh --app bazaar \
#       --paths 'apps/bazaar/app/dashboard/page.tsx,packages/core/ui/index.ts' \
#       --new 'apps/bazaar/app/dashboard/returns/page.tsx' \
#       --export 'packages/core/ui/index.ts:DataGrid' \
#       --port 3012
#
# --port is for a NEW app's port - one nothing has claimed yet. It FAILS when the port
# is already mapped in docker-compose.dev.yml, which is the right answer for a new app
# and a FALSE FAILURE for an existing one. A card in an app that already has a mapped
# port (bazaar 3007, etebar 3001, ...) must NOT pass --port at all.
#
# Exit 0 = every check passed. Exit 1 = at least one failed; do not dispatch.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"

APP=""; PATHS=""; NEW=""; PORTS=""; EXPORTS=()
fail=0; checks=0

usage() { sed -n '2,/^[^#]/p' "$0" | grep '^#' | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

while [ $# -gt 0 ]; do
  case "$1" in
    --app)    APP="$2"; shift 2 ;;
    --paths)  PATHS="$2"; shift 2 ;;            # must exist
    --new)    NEW="$2"; shift 2 ;;              # must NOT exist yet
    --export) EXPORTS+=("$2"); shift 2 ;;       # file.ts:SymbolName
    --port)   PORTS="${PORTS}${PORTS:+,}$2"; shift 2 ;;
    -h|--help) usage 0 ;;
    *) echo "unknown argument: $1" >&2; usage 1 ;;
  esac
done

ok()   { printf '  \033[32m✓\033[0m %s\n' "$1"; checks=$((checks+1)); }
bad()  { printf '  \033[31m✗\033[0m %s\n' "$1"; checks=$((checks+1)); fail=$((fail+1)); }
warn() { printf '  \033[33m!\033[0m %s\n' "$1"; }

split() { echo "$1" | tr ',' '\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//' | grep -v '^$'; }

if [ -n "$APP" ]; then
  echo "app:"
  if [ -d "apps/$APP" ]; then ok "apps/$APP exists"
  elif [ -d "services/$APP" ]; then ok "services/$APP exists"
  else bad "neither apps/$APP nor services/$APP exists — wrong app name?"; fi
fi

if [ -n "$PATHS" ]; then
  echo "paths the card copies from or edits (must exist):"
  while read -r p; do
    if [ -e "$p" ]; then
      if [ -f "$p" ]; then ok "$p ($(wc -l < "$p") lines)"; else ok "$p/ (directory)"; fi
    else
      bad "$p — DOES NOT EXIST"
      base=$(basename "$p")
      near=$(git ls-files "*$base" | head -3)
      [ -n "$near" ] && warn "closest matches: $(echo "$near" | tr '\n' ' ')"
    fi
  done < <(split "$PATHS")
fi

if [ -n "$NEW" ]; then
  echo "paths the card creates (must NOT exist yet):"
  while read -r p; do
    if [ -e "$p" ]; then bad "$p already exists — card would overwrite it"
    else ok "$p is free"; fi
  done < <(split "$NEW")
fi

if [ ${#EXPORTS[@]} -gt 0 ]; then
  echo "exports the card relies on:"
  for e in "${EXPORTS[@]}"; do
    file="${e%%:*}"; sym="${e##*:}"
    if [ ! -f "$file" ]; then bad "$sym — $file does not exist"; continue; fi
    line=$(grep -nE "export .*\b${sym}\b|export \{[^}]*\b${sym}\b" "$file" | head -1)
    if [ -n "$line" ]; then ok "$sym — $file:${line%%:*}"
    elif via=$(
        # barrel file: follow `export * from './x'` one level down
        dir=$(dirname "$file")
        grep -oE "export \* from '[^']+'" "$file" 2>/dev/null | sed "s/.*'\(.*\)'/\1/" |
        while read -r rel; do
          for cand in "$dir/$rel.ts" "$dir/$rel.tsx" "$dir/$rel/index.ts" "$dir/$rel/index.tsx"; do
            [ -f "$cand" ] || continue
            if grep -qE "export .*\b${sym}\b|export \{[^}]*\b${sym}\b" "$cand"; then
              echo "$rel"; exit 0
            fi
          done
        done | head -1 | grep .
      ); then
      ok "$sym — re-exported from $file via '$via'"
    else
      bad "$sym is NOT exported from $file"
      alt=$(grep -rnE "export .*\b${sym}\b" --include='*.ts' --include='*.tsx' packages apps services 2>/dev/null | head -2)
      [ -n "$alt" ] && warn "exported here instead: $(echo "$alt" | cut -d: -f1,2 | tr '\n' ' ')"
    fi
  done
fi

if [ -n "$PORTS" ]; then
  echo "ports:"
  while read -r port; do
    taken=$(grep -nE "['\"]?${port}:[0-9]+" docker-compose.dev.yml 2>/dev/null | head -2)
    listening=$( (ss -ltn 2>/dev/null || netstat -ltn 2>/dev/null) | grep -E "[:.]${port}\b" | head -1)
    if [ -n "$taken" ]; then
      bad "$port is already mapped in docker-compose.dev.yml: $(echo "$taken" | head -1 | tr -s ' ')"
      warn "--port is for a NEW app. If $port is already this card's own app's port, this is a FALSE failure - re-run without --port."
    elif [ -n "$listening" ]; then bad "$port is already listening on this host"
    else ok "$port is free (compose + host)"; fi
  done < <(split "$PORTS")
fi

echo
if [ "$checks" -eq 0 ]; then
  echo "nothing to check — pass --paths / --new / --export / --port"; usage 1
fi
if [ "$fail" -eq 0 ]; then
  printf '\033[32mPREFLIGHT PASS\033[0m — %d checks, 0 failures. Safe to dispatch.\n' "$checks"
else
  printf '\033[31mPREFLIGHT FAIL\033[0m — %d of %d checks failed. Fix the card before dispatching.\n' "$fail" "$checks"
fi
exit $(( fail > 0 ))
