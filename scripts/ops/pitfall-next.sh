#!/usr/bin/env bash
# pitfall-next.sh — which ت<N> numbers in docs/core/playbook/PITFALLS.md are taken,
# which (if any) are DUPLICATED, and what the next free number is.
#
#   ./scripts/ops/pitfall-next.sh          # summary + next free number
#   ./scripts/ops/pitfall-next.sh --list   # every number with its heading
#
# Why this exists: the entries are NOT in numeric order in the file, so reading the
# end of the file and guessing "the next one is free" is wrong. Two consecutive
# sessions did exactly that and created a second ت۳۱ (1405/07/12 and 07/13). A number
# is an entry's identity and is cited from outside the file, so a duplicate makes
# every citation ambiguous.
#
# Exit 0 = numbering is sound. Exit 1 = a duplicate exists; fix it before adding.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
FILE=docs/core/playbook/PITFALLS.md
LIST=0
[ "${1:-}" = "--list" ] && LIST=1
[ "${1:-}" = "-h" ] || [ "${1:-}" = "--help" ] && {
  sed -n '2,/^[^#]/p' "$0" | grep '^#' | sed 's/^# \{0,1\}//'; exit 0; }

# Persian digits -> ASCII, then "line<TAB>number<TAB>heading"
rows=$(grep -n '^## ت[۰-۹]\+ ' "$FILE" \
  | sed 's/^\([0-9]*\):## ت\([۰-۹]*\) —* *\(.*\)$/\1\t\2\t\3/' \
  | sed 'y/۰۱۲۳۴۵۶۷۸۹/0123456789/')

[ -z "$rows" ] && { echo "no ت<N> headings found in $FILE — wrong file?" >&2; exit 1; }

count=$(printf '%s\n' "$rows" | wc -l)
nums=$(printf '%s\n' "$rows" | cut -f2 | sort -n)
max=$(printf '%s\n' "$nums" | tail -1)
dups=$(printf '%s\n' "$nums" | uniq -d)

if [ "$LIST" -eq 1 ]; then
  printf '%s\n' "$rows" | sort -t"$(printf '\t')" -k2 -n \
    | awk -F'\t' '{printf "  ت%-4s %s:%-5s %s\n", $2, "'"$FILE"'", $1, $3}'
  echo
fi

# gaps: numbers below max that nothing uses
gaps=""
i=1
while [ "$i" -le "$max" ]; do
  printf '%s\n' "$nums" | grep -qx "$i" || gaps="${gaps}${gaps:+ }ت${i}"
  i=$((i+1))
done

echo "$FILE — $count entries, highest is ت${max}"
[ -n "$gaps" ] && echo "unused below the top: $gaps  (do NOT reuse — a gap may be a number cited from outside)"

if [ -n "$dups" ]; then
  echo
  echo "DUPLICATE NUMBER(S): $(printf '%s ' $dups)"
  for d in $dups; do
    printf '%s\n' "$rows" | awk -F'\t' -v d="$d" '$2==d {printf "    %s:%s  %s\n", "'"$FILE"'", $1, $3}'
  done
  echo
  echo "Fix the duplicate BEFORE adding anything. Before renumbering, check which"
  echo "number is cited from outside the file — that one keeps it:"
  echo "    grep -rn 'ت<N>' --include='*.md' . | grep -v PITFALLS.md"
  exit 1
fi

echo "next free number: ت$((max+1))"
