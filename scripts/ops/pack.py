#!/usr/bin/env python3
"""pack.py — یک ردیف از PACK.md را بخوان بی خواندن کل PACK. دیده‌شده: PACK.md ی
smart-org/chat به ۱۰۵KB رسیده بود و ۳۴۵ بار خوانده شد (≈۸۱۹KB) — هم مدیر، هم هر
کارگر — چون قرارداد کارگر می‌گفت «PACK.md ... کوتاه است، آن را هم بخوان». دیگر
کوتاه نیست. طرح: docs/core/ops/IMPLEMENTATION_MANAGEMENT.md §۴-۱.

زیرفرمان‌ها (<pack> = مسیر PACK.md، یا پوشه‌ی app/phase ای که PACK.md دارد):

  header                 سربرگ (پیش از اولین «##») + نام ستون‌های جدول مالکیت.
  row <N>                ردیف کارت N + سربرگ — همان چیزی که کارگر به‌جای خواندن
                          کل PACK می‌خواند. N فارسی یا لاتین (۱۹ == 19).
  status [--status S]
         [--wave N] [--agent A] [--paths]
                          ردیف‌های فیلترشده، فشرده (پیش‌فرض بی ستون paths).
  lint                    بایت کل، بایت «فعال» (بی خط اشاره‌ی بایگانی)، کارت‌های
                          بیش از ۴۰ خط (IMPL §۴-۷)، ردیف‌های ✅ بی commit، کارت‌های
                          بی‌ردیف و ردیف‌های بی‌فایل. همیشه exit 0 — فقط گزارش می‌دهد.
  archive [--apply]       طرح (پیش‌فرض dry-run) برای بردن بخش‌های «## Decisions/
                          Outcome(s)…» ی تمام‌شده (همه‌ی کارت‌هایش ✅) و قدیمی‌تر از
                          دو بخش تازه‌تر، به PACK-archive.md (append، هرگز
                          overwrite). هر بخش منتقل‌شده یک خط اشاره در PACK.md
                          جا می‌گذارد. جدول مالکیت هرگز منتقل نمی‌شود.

محدودیت شناخته‌شده (صادقانه، نه پنهان): تشخیص «کدام کارت‌ها را این بخش روایت
می‌کند» با یک regex ساده‌ی «card N / کارت N» است، نه فهم معنایی. یک نگه‌داری شده:
ارجاع‌هایی که بی‌واسطه بعد از «phase-0» یا «فاز ۰» می‌آیند نادیده گرفته می‌شوند
(شماره‌گذاری یک pack دیگر است، نه این pack) — بدونش «phase-0 card ۵» غلط به
ردیف ۵ ی همین pack می‌چسبید. ارجاع‌هایی که به هیچ ردیفی نمی‌رسند، آن بخش را
نامطمئن (نه ✅) می‌کنند، محافظه‌کارانه. جدول‌ها با split ساده‌ی «|» خوانده می‌شوند؛
سلولی با یک «|» واقعی (نه در این pack، دیده نشد) جدول را به‌هم می‌ریزد.

کش ندارد؛ هر بار از دیسک می‌خواند. خروجی همیشه JSON با `ensure_ascii=False`.
"""
import argparse
import json
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]

PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
LATIN_DIGITS = "0123456789"
_P2L = str.maketrans(PERSIAN_DIGITS, LATIN_DIGITS)

HEADING_RE = re.compile(r"^(#{1,6})\s+(.*)$")
TABLE_ROW_RE = re.compile(r"^\s*\|.*\|\s*$")
SEP_ROW_RE = re.compile(r"^\s*\|[\s:|-]+\|\s*$")
LINK_RE = re.compile(r"^\[([^\]]+)\]\(([^)]+)\)$")
HEADER_SEG_RE = re.compile(r"(?:^|[·\n]|\.\s)\s*([A-Za-z][A-Za-z §]{1,60}):\s", re.MULTILINE)
DECISION_OUTCOME_RE = re.compile(r"decision|outcome", re.IGNORECASE)
CARD_REF_RE = re.compile(r"(?:[Cc]ard|کارت)[`‌]?\s*([۰-۹0-9]{1,3}[A-Za-z]?)\b")
POINTER_RE = re.compile(r"^>\s*بایگانی:.*⇒\s*PACK-archive\.md#\S+.*$", re.MULTILINE)
JALALI_DATE_RE = re.compile(r"(?:۱۴[۰-۹]{2}|14\d{2})/[۰-۹0-9]{2}/[۰-۹0-9]{2}")


class PackError(Exception):
    def __init__(self, message, extra=None):
        super().__init__(message)
        self.message = message
        self.extra = extra or {}


def normalize_digits(s):
    return s.translate(_P2L)


def rel_to_repo(p):
    try:
        return str(p.relative_to(REPO_ROOT))
    except ValueError:
        return str(p)


# ------------------------------------------------------------- یافتن فایل

def resolve_pack_path(arg):
    p = Path(arg)
    candidates = [p] if p.is_absolute() else [Path.cwd() / p, REPO_ROOT / p]
    for c in candidates:
        if c.is_file() and c.name == "PACK.md":
            return c.resolve()
        if c.is_dir() and (c / "PACK.md").is_file():
            return (c / "PACK.md").resolve()
    raise PackError(f"PACK.md پیدا نشد برای «{arg}»")


# --------------------------------------------------------------- پارسِر

def iter_headings(lines):
    """(شماره خط از ۰، سطح، عنوان) برای هر heading؛ از فنس‌های کد (```) رد می‌شود."""
    in_fence = False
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


def split_row(line):
    s = line.strip()
    if s.startswith("|"):
        s = s[1:]
    if s.endswith("|"):
        s = s[: -1]
    return [c.strip() for c in s.split("|")]


def find_table(lines, start, end):
    """اولین جدول (ردیف سربرگ + ردیف جداکننده + ردیف‌های داده) در lines[start:end]."""
    i = start
    while i < end - 1:
        if TABLE_ROW_RE.match(lines[i]) and SEP_ROW_RE.match(lines[i + 1]):
            header_cells = split_row(lines[i])
            data_start = i + 2
            data_end = data_start
            while data_end < end and TABLE_ROW_RE.match(lines[data_end]):
                data_end += 1
            return header_cells, data_start, data_end
        i += 1
    return None, None, None


def parse_header_fields(header_text):
    matches = list(HEADER_SEG_RE.finditer(header_text))
    fields = {}
    for i, m in enumerate(matches):
        label = m.group(1).strip().lower()
        start = m.end()
        end = matches[i + 1].start() if i + 1 < len(matches) else len(header_text)
        value = header_text[start:end].strip()
        if label not in fields:
            fields[label] = value
    return fields


def pick(fields, *prefixes):
    for key, val in fields.items():
        for p in prefixes:
            if key == p or key.startswith(p):
                return val
    return None


class Row:
    __slots__ = ("label", "href", "cells", "line_idx", "card_path")

    def __init__(self, label, href, cells, line_idx, card_path):
        self.label = label
        self.href = href
        self.cells = cells
        self.line_idx = line_idx
        self.card_path = card_path

    def norm_label(self):
        return normalize_digits(self.label).lower()


class PackDoc:
    def __init__(self, path):
        self.path = path
        self.text = path.read_text(encoding="utf-8")
        self.lines = self.text.splitlines()
        self.pack_bytes = path.stat().st_size
        self.headings = list(iter_headings(self.lines))

        self.title = None
        for idx, level, title in self.headings:
            if level == 1:
                self.title = title
                break

        first_h2 = None
        for idx, level, title in self.headings:
            if level == 2:
                first_h2 = idx
                break
        self.first_h2_idx = first_h2 if first_h2 is not None else len(self.lines)

        header_text = "\n".join(self.lines[: self.first_h2_idx])
        self.header_fields = parse_header_fields(header_text)

        section_end = len(self.lines)
        for idx, level, title in self.headings:
            if idx > self.first_h2_idx and level <= 2:
                section_end = idx
                break

        self.columns, data_start, data_end = find_table(
            self.lines, self.first_h2_idx + 1, section_end
        )
        self.rows = []
        if self.columns is not None:
            for i in range(data_start, data_end):
                cells = split_row(self.lines[i])
                first = cells[0] if cells else ""
                m = LINK_RE.match(first)
                if m:
                    label, href = m.group(1), m.group(2)
                else:
                    label, href = first, None
                card_path = None
                if href:
                    card_path = (self.path.parent / href).resolve()
                self.rows.append(Row(label, href, cells, i, card_path))

        self.rows_by_norm = {r.norm_label(): r for r in self.rows}

    def header_json(self):
        return {
            "title": self.title,
            "spec": pick(self.header_fields, "spec"),
            "plan": pick(self.header_fields, "plan"),
            "copy_reference": pick(self.header_fields, "copy reference"),
            "parallel": pick(self.header_fields, "parallel sessions", "parallel"),
            "commit_prefix": pick(self.header_fields, "commit prefix", "commit"),
            "columns": self.columns or [],
        }

    def col_index(self, *keywords):
        if not self.columns:
            return None
        for i, c in enumerate(self.columns):
            cl = c.lower()
            if any(k in cl for k in keywords):
                return i
        return None

    def cell(self, row, idx):
        if idx is None or idx >= len(row.cells):
            return None
        return row.cells[idx]


def load_pack(arg):
    path = resolve_pack_path(arg)
    return PackDoc(path)


# ---------------------------------------------------------- خروجی ≤ ۳KB

def shrink_to_fit(obj, shrink_paths, max_bytes):
    """اگر dumps(obj) از max_bytes بگذرد، مقادیر رشته‌ایِ shrink_paths (هر کدام
    (dict, key)) را به‌ترتیب کوتاه می‌کند تا جا بیفتد. برای محافظت از ردیف‌های
    بسیار پر از آینده، نه برای داده‌ی امروز (که از مرز خیلی دورتر است)."""

    def size():
        return len(json.dumps(obj, ensure_ascii=False).encode("utf-8"))

    for d, key in shrink_paths:
        if size() <= max_bytes:
            return
        if d is None or key not in d or not isinstance(d[key], str):
            continue
        while size() > max_bytes and len(d[key]) > 40:
            d[key] = d[key][: len(d[key]) - 80].rstrip() + " …(کوتاه‌شده)"


# ------------------------------------------------------------- زیرفرمان‌ها

def cmd_header(doc, args):
    return doc.header_json()


def cmd_row(doc, args):
    target = normalize_digits(args.number).lower()
    row = doc.rows_by_norm.get(target)
    if row is None:
        available = sorted(doc.rows_by_norm.keys())
        raise PackError(
            f"ردیف «{args.number}» در جدول مالکیت پیدا نشد",
            {"ردیف‌های_موجود": available},
        )
    cells = {}
    for i, col in enumerate(doc.columns):
        cells[col] = row.cells[i] if i < len(row.cells) else None
    out = {
        "number": row.label,
        "card_file": rel_to_repo(row.card_path) if row.card_path else None,
        "card_file_missing": bool(row.card_path and not row.card_path.is_file()),
        "card_lines": (
            len(row.card_path.read_text(encoding="utf-8").splitlines())
            if row.card_path and row.card_path.is_file()
            else None
        ),
        "cells": cells,
        "pack": doc.header_json(),
    }
    # ستون «پیشرفته» ترین نامزد کوتاه‌شدن است اگر یک pack آینده واقعاً پُر باشد.
    shrink_to_fit(
        out,
        [
            (out["pack"], "copy_reference"),
            (out["pack"], "spec"),
            (out["pack"], "plan"),
            (out["pack"], "commit_prefix"),
            (out["cells"], doc.columns[doc.col_index("status") or -1] if doc.columns else None),
        ],
        3072,
    )
    return out


def cmd_status(doc, args):
    status_idx = doc.col_index("status")
    wave_idx = doc.col_index("wave")
    agent_idx = doc.col_index("agent")
    paths_idx = doc.col_index("path")

    def matches(row):
        if args.status is not None:
            cell = (doc.cell(row, status_idx) or "").strip()
            if not cell.startswith(args.status):
                return False
        if args.wave is not None:
            cell = (doc.cell(row, wave_idx) or "").strip().lstrip("*").strip()
            m = re.match(r"^([۰-۹0-9]+)", cell)
            got = normalize_digits(m.group(1)) if m else None
            if got != normalize_digits(args.wave):
                return False
        if args.agent is not None:
            cell = (doc.cell(row, agent_idx) or "").replace("`", "")
            if args.agent.lower() not in cell.lower():
                return False
        return True

    out_rows = []
    for row in doc.rows:
        if not matches(row):
            continue
        entry = {"#": row.label}
        if status_idx is not None:
            entry["status"] = doc.cell(row, status_idx)
        if agent_idx is not None:
            entry["agent"] = doc.cell(row, agent_idx)
        if wave_idx is not None:
            entry["wave"] = doc.cell(row, wave_idx)
        commit_idx = doc.col_index("commit")
        if commit_idx is not None:
            entry["commit"] = doc.cell(row, commit_idx)
        if args.paths and paths_idx is not None:
            entry["paths"] = doc.cell(row, paths_idx)
        out_rows.append(entry)

    return {
        "filters": {"status": args.status, "wave": args.wave, "agent": args.agent},
        "count": len(out_rows),
        "rows": out_rows,
    }


def cmd_lint(doc, args):
    active_bytes = doc.pack_bytes
    for m in POINTER_RE.finditer(doc.text):
        active_bytes -= len(m.group(0).encode("utf-8")) + 1

    cards_over_40 = []
    cards_dir = doc.path.parent / "cards"
    card_files = sorted(cards_dir.glob("*.md")) if cards_dir.is_dir() else []
    for f in card_files:
        n = len(f.read_text(encoding="utf-8").splitlines())
        if n > 40:
            cards_over_40.append({"card": f.stem, "lines": n})

    status_idx = doc.col_index("status")
    commit_idx = doc.col_index("commit")
    rows_done_without_commit = []
    if status_idx is not None and commit_idx is not None:
        for row in doc.rows:
            status = (doc.cell(row, status_idx) or "").strip()
            commit = (doc.cell(row, commit_idx) or "").strip()
            if status.startswith("✅") and not commit:
                rows_done_without_commit.append(row.label)

    row_stems = {Path(r.href).stem for r in doc.rows if r.href}
    card_stems = {f.stem for f in card_files}
    cards_missing_row = sorted(card_stems - row_stems)
    rows_missing_file = sorted(
        r.label for r in doc.rows if r.href and not (r.card_path and r.card_path.is_file())
    )

    return {
        "pack_bytes": doc.pack_bytes,
        "active_bytes": active_bytes,
        "over_15kb": active_bytes > 15 * 1024,
        "cards_over_40_lines": cards_over_40,
        "rows_done_without_commit": rows_done_without_commit,
        "cards_missing_row": cards_missing_row,
        "rows_missing_file": rows_missing_file,
    }


# --------------------------------------------------------- archive

def slugify(heading):
    s = heading.strip().lower()
    s = re.sub(r"[`*_]", "", s)
    s = re.sub(r"[^\w\s-]", "", s, flags=re.UNICODE)
    s = re.sub(r"\s+", "-", s.strip())
    return s or "بخش"


def find_date(heading, body):
    m = JALALI_DATE_RE.search(heading) or JALALI_DATE_RE.search(body[:400])
    return normalize_digits(m.group(0)) if m else "تاریخ‌نامعلوم"


def extract_card_refs(text):
    refs = set()
    for m in CARD_REF_RE.finditer(text):
        before = text[max(0, m.start() - 14) : m.start()].lower()
        if "phase-0" in before or "فاز ۰" in before or "فاز۰" in before:
            continue
        refs.add(normalize_digits(m.group(1)).lower())
    return refs


def section_span(headings, i):
    """بازه‌ی [start_line, end_line) برای headings[i]، تا اولین heading بعدی با
    سطح <= سطح خودش (مثل find_section_body در handoff.py)."""
    start_line, level, _ = headings[i]
    end_line = None
    for j in range(i + 1, len(headings)):
        l2, lvl2, _ = headings[j]
        if lvl2 <= level:
            end_line = l2
            break
    return start_line, end_line


def plan_archive(doc):
    status_idx = doc.col_index("status")
    candidates = []
    for i, (line_idx, level, title) in enumerate(doc.headings):
        if level == 2 and DECISION_OUTCOME_RE.search(title):
            candidates.append(i)

    protected = set(candidates[-2:]) if len(candidates) >= 1 else set()
    older = candidates[:-2] if len(candidates) > 2 else []

    entries = []
    for i in older:
        line_idx, level, title = doc.headings[i]
        start, end = section_span(doc.headings, i)
        end = end if end is not None else len(doc.lines)
        body = "\n".join(doc.lines[start:end])
        refs = extract_card_refs(body)
        reason = None
        all_done = False
        if not refs:
            reason = "no_card_refs_found"
        else:
            unresolved = [r for r in refs if r not in doc.rows_by_norm]
            if unresolved:
                reason = f"unresolved_refs: {sorted(unresolved)}"
            elif status_idx is None:
                reason = "no_status_column"
            else:
                not_done = [
                    r
                    for r in refs
                    if not (doc.cell(doc.rows_by_norm[r], status_idx) or "").strip().startswith("✅")
                ]
                if not_done:
                    reason = f"not_done: {sorted(not_done)}"
                else:
                    all_done = True
        date = find_date(title, body)
        entries.append(
            {
                "heading_list_index": i,
                "title": title,
                "start_line": start,
                "end_line": end,
                "cards_referenced": sorted(refs),
                "eligible": all_done,
                "reason": reason,
                "anchor": slugify(title),
                "date": date,
            }
        )

    protected_titles = [doc.headings[i][2] for i in sorted(protected)]
    return entries, protected_titles


def cmd_archive(doc, args):
    entries, protected_titles = plan_archive(doc)
    archivable = [e for e in entries if e["eligible"]]

    bytes_saved = 0
    pointer_bytes = 0
    pointer_lines = {}
    for e in archivable:
        span_text = "\n".join(doc.lines[e["start_line"] : e["end_line"]])
        bytes_saved += len(span_text.encode("utf-8")) + 1
        pointer = f"> بایگانی: {e['title']} ⇒ PACK-archive.md#{e['anchor']} ({e['date']})"
        pointer_lines[e["start_line"]] = pointer
        pointer_bytes += len(pointer.encode("utf-8")) + 1

    bytes_after = doc.pack_bytes - bytes_saved + pointer_bytes

    result = {
        "mode": "apply" if args.apply else "dry-run",
        "pack_bytes_before": doc.pack_bytes,
        "pack_bytes_after_estimate": bytes_after,
        "protected_newest_two": protected_titles,
        "archivable": [
            {"heading": e["title"], "anchor": e["anchor"], "date": e["date"], "cards": e["cards_referenced"]}
            for e in archivable
        ],
        "skipped": [
            {"heading": e["title"], "reason": e["reason"], "cards": e["cards_referenced"]}
            for e in entries
            if not e["eligible"]
        ],
    }

    if not args.apply:
        return result

    if not archivable:
        result["applied"] = False
        return result

    spans = sorted((e["start_line"], e["end_line"]) for e in archivable)
    span_by_start = {e["start_line"]: e for e in archivable}

    new_lines = []
    archived_blocks = []
    i = 0
    si = 0
    while i < len(doc.lines):
        if si < len(spans) and i == spans[si][0]:
            start, end = spans[si]
            e = span_by_start[start]
            archived_blocks.append("\n".join(doc.lines[start:end]))
            new_lines.append(pointer_lines[start])
            i = end
            si += 1
        else:
            new_lines.append(doc.lines[i])
            i += 1

    archive_path = doc.path.parent / "PACK-archive.md"
    existing = archive_path.read_text(encoding="utf-8") if archive_path.is_file() else (
        "<!-- بایگانی PACK — فقط افزوده می‌شود، هرگز بازنویسی نمی‌شود -->\n"
    )
    addition = "\n\n" + "\n\n".join(archived_blocks) + "\n"
    archive_path.write_text(existing.rstrip("\n") + "\n" + addition.lstrip("\n"), encoding="utf-8")

    doc.path.write_text("\n".join(new_lines) + "\n", encoding="utf-8")

    result["applied"] = True
    result["archive_file"] = rel_to_repo(archive_path)
    return result


# --------------------------------------------------------------------- CLI

def build_parser():
    p = argparse.ArgumentParser(prog="pack.py", description=__doc__.splitlines()[0])
    p.add_argument("pack", help="مسیر PACK.md یا پوشه‌ی app/phase")
    sub = p.add_subparsers(dest="cmd", required=True)

    sub.add_parser("header")

    p_row = sub.add_parser("row")
    p_row.add_argument("number")

    p_status = sub.add_parser("status")
    p_status.add_argument("--status")
    p_status.add_argument("--wave")
    p_status.add_argument("--agent")
    p_status.add_argument("--paths", action="store_true")

    sub.add_parser("lint")

    p_archive = sub.add_parser("archive")
    p_archive.add_argument("--apply", action="store_true")

    return p


DISPATCH = {
    "header": cmd_header,
    "row": cmd_row,
    "status": cmd_status,
    "lint": cmd_lint,
    "archive": cmd_archive,
}


def main(argv=None):
    args = build_parser().parse_args(sys.argv[1:] if argv is None else argv)
    try:
        doc = load_pack(args.pack)
        out = DISPATCH[args.cmd](doc, args)
    except PackError as e:
        payload = {"خطا": e.message}
        payload.update(e.extra)
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return 1
    print(json.dumps(out, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
