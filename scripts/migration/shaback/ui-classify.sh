#!/usr/bin/env bash
# Usage: ui-classify.sh <shaback_ui_dir> <core_ui_dir> <vendor_ui_dir>
# Classifies every file in <shaback_ui_dir> by comparing import-stripped, whitespace-free content.
set -euo pipefail
S=$1; C=$2; V=$3
norm() { [ -f "$1" ] || { echo "__MISSING__"; return; }
  perl -0pe 's/^\s*import\s[\s\S]*?\sfrom\s+["\x27][^"\x27]+["\x27];?[ \t]*$//mg; s/^\s*import\s+["\x27][^"\x27]+["\x27];?[ \t]*$//mg; s/^\s*["\x27]use client["\x27];?//mg; s/^\s*\/\/.*$//mg' "$1" \
  | tr -d ' \t\n\r;' | sed 's/,}/}/g; s/,)/)/g; s/,]/]/g' | tr '"' "'"; }
printf "| file | class | vendor-match |\n|---|---|---|\n"
for f in $(cd "$S" && find . -maxdepth 1 -type f \( -name '*.tsx' -o -name '*.ts' \) | sed 's|^\./||' | sort); do
  if [ ! -s "$S/$f" ]; then printf "| %s | empty | - |\n" "$f"; continue; fi
  s=$(norm "$S/$f"); c=$(norm "$C/$f"); v=$(norm "$V/$f")
  if [ "$c" = "__MISSING__" ]; then
    cls=$([ "$v" = "__MISSING__" ] && echo "shaback-only" || echo "shaback-only-in-vendor")
  elif [ "$s" = "$c" ]; then cls="identical-modulo-imports"
  else cls="drift"; fi
  vm="-"; [ "$v" != "__MISSING__" ] && { [ "$s" = "$v" ] && vm="shaback=vendor"; [ "$c" = "$v" ] && vm="${vm/-/}core=vendor"; [ "$vm" = "-" ] && vm="neither"; }
  printf "| %s | %s | %s |\n" "$f" "$cls" "$vm"
done
