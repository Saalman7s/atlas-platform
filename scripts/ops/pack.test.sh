#!/usr/bin/env bash
# pack.test.sh — acceptance test for pack.py (EXC-M3 card 02).
#
# Part 1 (real pack, read-only): every read subcommand on the live SMO pack
# (docs/smart-org/tasks/chat/PACK.md) must print valid JSON, row output must
# stay under 3KB, and the SMO pack itself must be byte-for-byte unmodified
# when this script exits.
#
# Part 2 (fixture, mutating): copies scripts/ops/fixtures/pack/sample/ to a
# scratch dir and runs `archive --apply` there, then checks mechanically that
# every line removed from PACK.md exists verbatim in PACK-archive.md and that
# PACK.md shrank. Never run --apply on anything but a scratch copy.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"

PACK_PY="scripts/ops/pack.py"
REAL_PACK="docs/smart-org/tasks/chat"
FIXTURE_SRC="scripts/ops/fixtures/pack/sample"

fail=0
# به stderr، نه stdout — چند فراخوان run_json خروجی‌اش را به فایل redirect
# می‌کنند و نباید این پیام‌ها وسط JSON بیفتند.
ok()   { printf '  \033[32m✓\033[0m %s\n' "$1" >&2; }
bad()  { printf '  \033[31m✗\033[0m %s\n' "$1" >&2; fail=$((fail + 1)); }

run_json() {
  # run_json <label> <args...> — asserts exit 0 and valid JSON, prints nothing on success
  local label="$1"; shift
  local out
  if ! out=$(python3 "$PACK_PY" "$@" 2>&1); then
    bad "$label — exit نافرمان: $out"
    return 1
  fi
  if ! printf '%s' "$out" | python3 -m json.tool >/dev/null 2>&1; then
    bad "$label — JSON نامعتبر: $out"
    return 1
  fi
  ok "$label"
  printf '%s' "$out"
}

echo "== بخش ۱: pack واقعی SMO (فقط‌خواندنی) =="

REAL_HASH_BEFORE=$(git hash-object "$REAL_PACK/PACK.md")

run_json "header" "$REAL_PACK" header >/dev/null
run_json "row 19" "$REAL_PACK" row 19 >/tmp/pack-test-row19.json
run_json "row ۴۹ (رقم فارسی)" "$REAL_PACK" row ۴۹ >/tmp/pack-test-row49.json
run_json "status --status ⬜" "$REAL_PACK" status --status ⬜ >/dev/null
run_json "lint" "$REAL_PACK" lint >/tmp/pack-test-lint.json
run_json "archive (dry-run)" "$REAL_PACK" archive >/tmp/pack-test-archive.json

row19_bytes=$(wc -c < /tmp/pack-test-row19.json)
row49_bytes=$(wc -c < /tmp/pack-test-row49.json)
if [ "$row19_bytes" -lt 3072 ]; then ok "row 19 < 3KB ($row19_bytes بایت)"; else bad "row 19 ≥ 3KB ($row19_bytes بایت)"; fi
if [ "$row49_bytes" -lt 3072 ]; then ok "row ۴۹ < 3KB ($row49_bytes بایت)"; else bad "row ۴۹ ≥ 3KB ($row49_bytes بایت)"; fi

REAL_HASH_AFTER=$(git hash-object "$REAL_PACK/PACK.md")
if [ "$REAL_HASH_BEFORE" = "$REAL_HASH_AFTER" ]; then
  ok "git status: SMO PACK.md دست‌نخورده ماند"
else
  bad "SMO PACK.md عوض شد! (نباید)"
fi
if ! git status --porcelain -- "$REAL_PACK/PACK.md" | grep -q .; then
  ok "git status --porcelain روی $REAL_PACK/PACK.md خالی است"
else
  bad "git status روی $REAL_PACK/PACK.md چیزی نشان می‌دهد"
fi

echo
echo "== گزارش اعداد واقعی SMO (برای مدیر) =="
python3 -c "
import json
lint = json.load(open('/tmp/pack-test-lint.json'))
archive = json.load(open('/tmp/pack-test-archive.json'))
print(f\"  pack_bytes={lint['pack_bytes']}  active_bytes={lint['active_bytes']}  over_15kb={lint['over_15kb']}\")
print(f\"  cards_over_40_lines={lint['cards_over_40_lines']}\")
print(f\"  archive dry-run: {len(archive['archivable'])} بخش قابل‌بایگانی، بایت بعد از آن≈{archive['pack_bytes_after_estimate']}\")
"

echo
echo "== بخش ۲: fixture (archive --apply روی کپی scratch) =="

SCRATCH=$(mktemp -d)
trap 'rm -rf "$SCRATCH"' EXIT
cp -r "$FIXTURE_SRC" "$SCRATCH/sample"

BEFORE_BYTES=$(wc -c < "$SCRATCH/sample/PACK.md")

run_json "fixture: header" "$SCRATCH/sample" header >/dev/null
run_json "fixture: lint" "$SCRATCH/sample" lint >/tmp/pack-test-fixture-lint.json
run_json "fixture: archive --apply" "$SCRATCH/sample" archive --apply >/tmp/pack-test-fixture-archive.json

AFTER_BYTES=$(wc -c < "$SCRATCH/sample/PACK.md")

python3 << 'PYEOF'
import json
lint = json.load(open("/tmp/pack-test-fixture-lint.json"))
assert lint["cards_missing_row"] == ["05"], lint["cards_missing_row"]
assert lint["rows_missing_file"] == ["۹"], lint["rows_missing_file"]
assert lint["rows_done_without_commit"] == ["۲"], lint["rows_done_without_commit"]
assert any(c["card"] == "03" and c["lines"] > 40 for c in lint["cards_over_40_lines"]), lint["cards_over_40_lines"]
print("  fixture lint assertions: OK")
PYEOF
if [ $? -eq 0 ]; then ok "fixture lint: cards_missing_row/rows_missing_file/rows_done_without_commit/cards_over_40_lines درست"; else bad "fixture lint assertions شکست خورد"; fi

if [ "$AFTER_BYTES" -lt "$BEFORE_BYTES" ]; then
  ok "fixture PACK.md کوچک شد ($BEFORE_BYTES → $AFTER_BYTES بایت)"
else
  bad "fixture PACK.md کوچک نشد ($BEFORE_BYTES → $AFTER_BYTES)"
fi

if [ ! -f "$SCRATCH/sample/PACK-archive.md" ]; then
  bad "PACK-archive.md ساخته نشد"
else
  ok "PACK-archive.md ساخته شد"
fi

python3 << 'PYEOF'
import json, sys
archive = json.load(open("/tmp/pack-test-fixture-archive.json"))
archivable_headings = {a["heading"] for a in archive["archivable"]}
expected = {
    "Decisions recorded by `TST-1` (۱۴۰۵/۰۱/۰۱)",
    "Outcomes recorded by `TST-2` (۱۴۰۵/۰۱/۰۲)",
}
skipped_headings = {s["heading"] for s in archive["skipped"]}
ok1 = archivable_headings == expected
ok2 = "Decisions recorded by `TST-3` (۱۴۰۵/۰۱/۰۳)" in skipped_headings
ok3 = set(archive["protected_newest_two"]) == {
    "Outcome of TST-4 (۱۴۰۵/۰۱/۰۴)",
    "Decisions recorded by `TST-5` (۱۴۰۵/۰۱/۰۵)",
}
if not (ok1 and ok2 and ok3):
    print("MISMATCH", archivable_headings, skipped_headings, archive["protected_newest_two"])
    sys.exit(1)
PYEOF
if [ $? -eq 0 ]; then
  ok "archive plan درست: TST-1/TST-2 بایگانی شد، TST-3 (کارت ناتمام) و دو بخش تازه‌تر ماندند"
else
  bad "archive plan غلط بود — جزئیات بالا"
fi

# هر خط حذف‌شده از PACK.md باید عیناً در PACK-archive.md باشد (بررسی مکانیکی، نه چشمی)
FIXTURE_SRC="$FIXTURE_SRC" SCRATCH="$SCRATCH" python3 << 'PYEOF'
import os
import sys
before = open(os.path.join(os.environ["FIXTURE_SRC"], "PACK.md"), encoding="utf-8").read().splitlines()
after = open(os.path.join(os.environ["SCRATCH"], "sample/PACK.md"), encoding="utf-8").read().splitlines()
archived = open(os.path.join(os.environ["SCRATCH"], "sample/PACK-archive.md"), encoding="utf-8").read()

removed = [l for l in before if l not in after]
# خطوطی که عیناً هم در before و هم در after هستند (خطوط مشترک، مثل جدول مالکیت)
# حذف‌شده نیستند؛ فقط سطرهایی که در after دیگر نیستند را بررسی کن.
missing_from_archive = [l for l in removed if l.strip() and l not in archived]
if missing_from_archive:
    print("NOT VERBATIM:", missing_from_archive[:5])
    sys.exit(1)
if not removed:
    print("no lines were removed — archive did nothing")
    sys.exit(1)
print(f"  {len(removed)} خط حذف‌شده، همه عیناً در PACK-archive.md")
PYEOF
if [ $? -eq 0 ]; then
  ok "diff مکانیکی: هر خط حذف‌شده عیناً در PACK-archive.md هست"
else
  bad "diff مکانیکی شکست خورد — جزئیات بالا"
fi

echo
if [ "$fail" -eq 0 ]; then
  echo "همه‌چیز سبز. ($REAL_HASH_BEFORE)"
  exit 0
else
  echo "$fail مورد شکست خورد."
  exit 1
fi
