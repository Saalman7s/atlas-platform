#!/usr/bin/env python3
"""handoff.py — تصمیم‌ها/کار باز/تله‌ها از یک HANDOFF یا گزارش تحویل، بی خواندن کل
فایل (دیده‌شده تا ۳۴۸KB برای همین سؤال، ۱۵۵ بار). طرح:
aatilis_ops/سازمان/EXC-بهره‌وری-و-تعالی/گزارش‌ها/1405-07-24-پرسش-ساختاریافته.md §۱.

استفاده:
  python3 scripts/ops/handoff.py <مسیر یا کد نوبت> --section تصمیم‌ها,کار-باز,تله‌ها

<مسیر یا کد نوبت>:
  - اگر شامل «/» باشد یا به «.md» ختم شود، مسیر فایل است (نسبت به cwd، بعد به ریشه‌ی
    مخزن اطلس).
  - وگرنه کد نوبت است (مثل EXC-M1، SMO-M14) و این‌طور پیدا می‌شود:
      ۱. نام فایل شامل کد — در docs/*/tasks/*/HANDOFF*.md (اطلس) و
         سازمان/*/گزارش*/*.md (aatilis_ops، مخزن خواهر در ..); کاندیدِ نام‌فایلی
         قوی‌تر از کاندیدِ محتوایی است.
      ۲. اگر نام‌فایلی نبود، متنِ فایل شامل کد — در همان دو مجموعه.
      اگر چند کاندید ماند، تازه‌ترین (mtime) انتخاب می‌شود؛ باقی در
      «سایر_کاندیدها»ی خروجی می‌آید تا گمراه‌کننده نباشد.

تطبیق heading با بخش خواسته‌شده **فازی** است (heading شامل کلمه باشد کافی است)، با
یک مترادف‌نامهٔ کوچک فارسی/انگلیسی برای سه بخش رایج (چون HANDOFF های اطلس بیشتر
انگلیسی‌اند: «Decisions»، «Open questions/work»، «Traps/pitfalls»).

هر بخش یک **فهرست** از headingهای مطابق می‌دهد، نه فقط یکی: HANDOFF ها append-only
رشد می‌کنند و معمولاً چند بار «کار باز»/«تله‌ها» دارند (یک نزدیک بالا، یکی در هر دور
تحویل بعدی) — فقط اولی یعنی تازه‌ترین را گم کنی، فقط آخری یعنی کار بازِ قدیمی‌ترِ
هنوز حل‌نشده را. بخشی که هیچ heading مطابقی نداشت فهرست خالی `[]` می‌دهد، نه `null` —
تفاوتش با «این بخش وجود ندارد» در خروجی دیده می‌شود.

کش ندارد؛ هر بار از دیسک می‌خواند.
"""
import json
import os
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
# AATILIS_OPS_DIR فقط برای تست؛ پیش‌فرض مخزن خواهر کنار atlas-platform.
AATILIS_OPS_DIR = Path(os.environ.get("AATILIS_OPS_DIR") or (REPO_ROOT.parent / "aatilis_ops"))

HEADING_RE = re.compile(r"^(#{1,6})\s+(.*)$")

SECTION_SYNONYMS = {
    "تصمیم": ["تصمیم", "decision"],
    "کار باز": ["کار باز", "open work", "open question", "open item", "open issue", "todo", "do this"],
    "تله": ["تله", "trap", "pitfall", "gotcha"],
}


class HandoffError(Exception):
    def __init__(self, message, extra=None):
        super().__init__(message)
        self.message = message
        self.extra = extra or {}


def normalize_section_token(token):
    t = token.strip().replace("-", " ").replace("‌", " ")
    t = re.sub(r"\s+", " ", t).strip()
    words = t.split(" ")
    if words and words[-1] in ("ها", "های"):
        root = " ".join(words[:-1]) or t
    else:
        root = t
    return root, t


def synonyms_for(token):
    root, normalized = normalize_section_token(token)
    base = SECTION_SYNONYMS.get(root)
    if base:
        return base
    return [root, normalized]


def iter_headings(text):
    """(index از ۰، سطح، عنوان) برای هر heading؛ از فنس‌های کد (```) رد می‌شود."""
    in_fence = False
    lines = text.splitlines()
    for i, line in enumerate(lines):
        stripped = line.strip()
        if stripped.startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        m = HEADING_RE.match(line)
        if m:
            yield i, len(m.group(1)), m.group(2).strip()


def find_section_body(lines, headings, synonyms):
    """همه‌ی headingهای مطابق را برمی‌گرداند، نه فقط اولی. HANDOFF ها append-only
    رشد می‌کنند — همین فایل‌ها هم «## کار باز» نزدیک بالا و هم «### کار باز به
    ترتیب» در یک دور تحویل بعدی را دارند؛ گرفتن فقط یکی (اول یا آخر) یعنی یا
    بخش تازه را گم کنی یا کار بازِ قدیمی‌ترِ هنوز حل‌نشده را — همان نیمه‌جوابی که
    این ابزار قرار است ندهد. ترتیب خروجی: سند، یعنی قدیمی‌ترین اول."""
    syn_lower = [s.lower() for s in synonyms]
    matches = []
    for idx, (i, level, title) in enumerate(headings):
        if not any(s in title.lower() for s in syn_lower):
            continue
        end = len(lines)
        for j, lvl, _ in headings[idx + 1 :]:
            if lvl <= level:
                end = j
                break
        body = "\n".join(lines[i + 1 : end]).strip()
        matches.append({"عنوان": title, "متن": body})
    return matches


# ------------------------------------------------------------- یافتن فایل

def is_path_like(arg):
    return "/" in arg or arg.lower().endswith(".md")


def resolve_explicit_path(arg):
    p = Path(arg)
    candidates = [p] if p.is_absolute() else [Path.cwd() / p, REPO_ROOT / p]
    for c in candidates:
        if c.is_file():
            return c.resolve()
    raise HandoffError(f"فایل «{arg}» پیدا نشد")


def candidate_files():
    atlas_files = sorted(REPO_ROOT.glob("docs/*/tasks/*/HANDOFF*.md"))
    aatilis_files = []
    if AATILIS_OPS_DIR.is_dir():
        aatilis_files = sorted(AATILIS_OPS_DIR.glob("سازمان/*/گزارش*/*.md"))
    return atlas_files + aatilis_files


def resolve_by_code(code):
    files = candidate_files()
    code_l = code.lower()

    filename_hits = [p for p in files if code_l in p.name.lower()]
    pool = filename_hits
    if not pool:
        content_hits = []
        for p in files:
            try:
                text = p.read_text(encoding="utf-8", errors="ignore")
            except OSError:
                continue
            if code in text:
                content_hits.append(p)
        pool = content_hits

    if not pool:
        raise HandoffError(
            f"کد «{code}» در هیچ HANDOFF (اطلس) یا گزارش تحویل (aatilis_ops) پیدا نشد"
        )

    pool.sort(key=lambda p: p.stat().st_mtime, reverse=True)
    chosen = pool[0]
    alt = [str(p) for p in pool[1:]]
    return chosen, alt


def resolve_target(arg):
    if is_path_like(arg):
        return resolve_explicit_path(arg), []
    return resolve_by_code(arg)


# ---------------------------------------------------------------- CLI

def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if len(argv) < 3 or argv[1] != "--section":
        print(
            json.dumps(
                {"خطا": "استفاده: handoff.py <مسیر یا کد نوبت> --section تصمیم‌ها,کار-باز,تله‌ها"},
                ensure_ascii=False,
                indent=2,
            )
        )
        return 1

    target_arg = argv[0]
    sections_arg = argv[2]
    section_tokens = [s.strip() for s in sections_arg.split(",") if s.strip()]

    try:
        path, alt = resolve_target(target_arg)
        text = path.read_text(encoding="utf-8")
    except HandoffError as e:
        payload = {"خطا": e.message}
        payload.update(e.extra)
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 1

    lines = text.splitlines()
    headings = list(iter_headings(text))

    result = {"مسیر": str(path)}
    if alt:
        result["سایر_کاندیدها"] = alt
    for token in section_tokens:
        result[token] = find_section_body(lines, headings, synonyms_for(token))

    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
