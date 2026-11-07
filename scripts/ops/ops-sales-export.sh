#!/usr/bin/env bash
# ops-sales-export.sh — one-way export of the secretary's (۰۲) allow-listed paths
# from `aatilis_ops` into a separate, smaller repo (the content that becomes
# `ops-sales.git`).
#
# Why a separate repo and not a sparse-checkout: sparse-checkout only shrinks the
# *working tree*. `.git` still carries full history of every path forever, and
# `git log -p -- <forbidden path>` or `git show <old commit>` reads it anyway.
# Copying only allow-listed paths into a separate destination repo means that
# repo's own `.git` never receives history for anything outside the allow-list —
# that is the actual boundary, not sparse-checkout's working-tree filter.
#
# The allow-list is hard-coded below, not an argument — one wrong CLI argument
# must never be able to widen the export boundary.
#
#   ./scripts/ops/ops-sales-export.sh --dest /srv/claude/sec01/ops-sales
#   ./scripts/ops/ops-sales-export.sh --dest /tmp/ops-sales-test --dry-run
#
# Deliberately no `--delete`: a file removed from aatilis_ops simply stays in the
# export until someone removes it there by hand. A blind `rsync --delete` aimed at
# the wrong destination has wiped a production tree before — this script can never
# do that, at the cost of the destination only ever growing on its own.
#
# One-way: aatilis_ops → destination, never the reverse. The return path for an
# approved contract/proposal file is a human decision (Saeed today — see
# docs/smart-org/features/staff-access/WORKSTATION.md §۴), not this script.
#
# Idempotent: re-running with no new/changed source files stages nothing and
# makes no commit (checked with `git diff --cached --quiet` before committing).
set -euo pipefail

SOURCE="${ATLAS_OPS_SALES_SOURCE:-$HOME/projects/aatilis_ops}"
# Default matches the station table in WORKSTATION.md §۴ — override with --dest
# for any other destination (e.g. a /tmp checkout for testing).
DEST="${ATLAS_OPS_SALES_DEST:-/srv/claude/sec01/ops-sales}"
DRY_RUN=0

# Allow-list — edit here only. Everything else in aatilis_ops (`تیم/`, `سازمان/`,
# `اسناد/مالی`, `اسناد/منابع-انسانی`, `اسناد/فنی`, `داده/آمار`, …) is never read.
# `tools/` is included read-only, for the secretary's assistant to use the repo's
# own tooling (Saeed's explicit request, DESIGN.md §۵) — it is not where her own
# documents are written.
ALLOW=(
  "اسناد/حقوقی/قراردادها"
  "اسناد/فروش/پروپوزال‌ها"
  "اسناد/مشتریان"
  "tools"
)

usage() { sed -n '2,24p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

while [ $# -gt 0 ]; do
  case "$1" in
    --dest)     DEST="$2"; shift 2 ;;
    --source)   SOURCE="$2"; shift 2 ;;   # override for tests only — never widen ALLOW
    --dry-run)  DRY_RUN=1; shift ;;
    -h|--help)  usage ;;
    *) echo "unknown argument: $1" >&2; usage 1 ;;
  esac
done

[ -d "$SOURCE/.git" ] || { echo "error: source is not a git checkout: $SOURCE" >&2; exit 1; }

if [ "$DRY_RUN" = 1 ]; then
  echo "DRY RUN — files that would be copied from $SOURCE to $DEST (none written):"
  for p in "${ALLOW[@]}"; do
    if [ ! -d "$SOURCE/$p" ]; then
      echo "warning: allow-listed path missing in source, skipping: $p" >&2
      continue
    fi
    # --itemize-changes against a destination that may not exist yet lists every
    # file as "new" — correct for a first run, and still shows real deltas on a
    # populated destination. rsync's itemize code is a fixed 11 columns followed
    # by one space (verified: `cd+++++++++ ./`, `>f+++++++++ name`); `cut -c13-`
    # keeps only the path after it, dropping the one non-itemize "created
    # directory …" notice rsync prints when the destination is missing. Every
    # remaining line is then prefixed with "$p/", which is what proves no
    # forbidden path can appear in this output.
    rsync -a --dry-run --itemize-changes "$SOURCE/$p/" "$DEST/$p/" 2>/dev/null \
      | grep -v '^created directory' \
      | grep -E '^[<>ch.*]' \
      | cut -c13- \
      | sed "s#^#$p/#"
  done
  exit 0
fi

mkdir -p "$DEST"
[ -d "$DEST/.git" ] || git -C "$DEST" init -q

for p in "${ALLOW[@]}"; do
  if [ ! -d "$SOURCE/$p" ]; then
    echo "warning: allow-listed path missing in source, skipping: $p" >&2
    continue
  fi
  mkdir -p "$DEST/$p"
  rsync -a "$SOURCE/$p/" "$DEST/$p/"
done

cd "$DEST"
git add -A -- "${ALLOW[@]}"
if git diff --cached --quiet; then
  echo "no changes — nothing to commit"
  exit 0
fi
git commit -q -m "export: sync from aatilis_ops ($(date '+%Y-%m-%d %H:%M:%S'))"
echo "committed: $(git rev-parse --short HEAD)"
