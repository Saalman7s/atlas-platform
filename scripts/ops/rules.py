#!/usr/bin/env python3
"""rules.py — «قاعده‌ی X کجاست؟» بدون خواندن کل IMPLEMENTATION_MANAGEMENT.md/AGENT_ORG.md/
TOKEN_ECONOMY.md (دیده‌شده تا ۳.۲M توکن حمل‌شده برای همین سؤال). طرح:
aatilis_ops/سازمان/EXC-بهره‌وری-و-تعالی/گزارش‌ها/1405-07-24-پرسش-ساختاریافته.md §۱.

جست‌وجو روی دو منبع:
  ۱. عنوان‌های heading (``#`` تا ``######``) در:
       - docs/core/ops/*.md
       - docs/smart-org/AGENT_ORG.md
       - AGENTS.md (ریشه‌ی مخزن)
       - docs/core/agents-md/*.md (اگر پوشه باشد — ممکن است هنوز نباشد)
  ۲. ردیف‌های جدول «قاعده | §» در docs/core/ops/MANAGER_CARD.md — چون قاعده‌ی خودِ آن
     فایل در سلول جدول است، نه در heading (فقط یک heading کل فایل را دارد).

تطبیق: زیررشته‌ای، بی‌حساسیت به حروف بزرگ/کوچک انگلیسی (فارسی حرف بزرگ/کوچک ندارد).
حداکثر ۱۰ نتیجه، به همان ترتیب فایل‌های بالا.

کش ندارد؛ هر بار فایل‌ها را از دیسک می‌خواند. خروجی: JSON از
``[{"سند", "§", "عنوان", "خط"}]``.

استفاده:
  python3 scripts/ops/rules.py <کلیدواژه>
"""
import json
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
MAX_RESULTS = 10

HEADING_RE = re.compile(r"^(#{1,6})\s+(.*)$")
SECTION_NUM_RE = re.compile(r"^([۰-۹0-9]+(?:[-ـ][۰-۹0-9]+)*)\.?\s+(.*)$")


def iter_headings(text):
    """(line_no (از ۱)، عنوان، §) برای هر heading؛ از فنس‌های کد (```) رد می‌شود."""
    in_fence = False
    for i, line in enumerate(text.splitlines(), start=1):
        stripped = line.strip()
        if stripped.startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        m = HEADING_RE.match(line)
        if not m:
            continue
        title = m.group(2).strip()
        sm = SECTION_NUM_RE.match(title)
        if sm:
            yield i, sm.group(2).strip(), sm.group(1)
        else:
            yield i, title, None


def search_headings(path, keyword, doc_name):
    hits = []
    if not path.is_file():
        return hits
    text = path.read_text(encoding="utf-8")
    kw = keyword.lower()
    for line_no, title, section in iter_headings(text):
        if kw in title.lower():
            hits.append({"سند": doc_name, "§": section, "عنوان": title, "خط": line_no})
    return hits


def split_table_row(line):
    s = line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[:-1]
    return [c.strip() for c in s.split("|")]


def is_separator_row(cells):
    non_empty = [c for c in cells if c.strip() != ""]
    if not non_empty:
        return False
    return all(re.fullmatch(r":?-{1,}:?", c.strip()) for c in non_empty)


def search_manager_card(path, keyword, doc_name):
    """ردیف‌های جدول «| قاعده | § |» ی MANAGER_CARD.md — رجوع ۲ الگوی جست‌وجو."""
    hits = []
    if not path.is_file():
        return hits
    kw = keyword.lower()
    for line_no, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        if not line.lstrip().startswith("|"):
            continue
        cells = split_table_row(line)
        if len(cells) < 2 or is_separator_row(cells):
            continue
        rule, section = cells[0], cells[1]
        if rule in ("قاعده", "") :
            continue  # سربرگ جدول
        if kw in rule.lower():
            hits.append({"سند": doc_name, "§": section or None, "عنوان": rule, "خط": line_no})
    return hits


def doc_name(path):
    return str(path.relative_to(REPO_ROOT))


def search_all(keyword):
    results = []

    ops_dir = REPO_ROOT / "docs/core/ops"
    for path in sorted(ops_dir.glob("*.md")):
        name = doc_name(path)
        results.extend(search_headings(path, keyword, name))
        if path.name == "MANAGER_CARD.md":
            results.extend(search_manager_card(path, keyword, name))

    agent_org = REPO_ROOT / "docs/smart-org/AGENT_ORG.md"
    results.extend(search_headings(agent_org, keyword, doc_name(agent_org)))

    agents_md = REPO_ROOT / "AGENTS.md"
    results.extend(search_headings(agents_md, keyword, doc_name(agents_md)))

    agents_md_dir = REPO_ROOT / "docs/core/agents-md"
    if agents_md_dir.is_dir():
        for path in sorted(agents_md_dir.glob("*.md")):
            results.extend(search_headings(path, keyword, doc_name(path)))

    return results[:MAX_RESULTS]


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) != 1:
        print(json.dumps({"خطا": "استفاده: rules.py <کلیدواژه>"}, ensure_ascii=False, indent=2))
        return 1
    result = search_all(argv[0])
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
