# Source — Article 149 depreciation table (جدول استهلاکات موضوع ماده ۱۴۹)

**STATUS: IN PROGRESS.** Groups 1–14 of 25 transcribed and verified below. Groups
15–25 remain. This file and `table.csv` are updated group-by-group as work
continues; do not treat this as final until this status line is removed.

## Official source

- **Document:** بخشنامه (circular) شماره **200/95/78**, صادره توسط «رئیس کل
  سازمان امور مالیاتی کشور» (Director-General, Iranian National Tax
  Administration), تاریخ **1395/11/04**, status on the registry: «معتبر
  (دائمی)» (in force, permanent).
- **Found via:** `https://regulation.tax.gov.ir/` (سامانه جامع مقررات مالیاتی —
  the tax administration's own official regulation/circular registry; the
  preferred source named in the card). Document page:
  `https://regulation.tax.gov.ir/lwvi?lid=txs5000085137&ty=mq`
- **Title on the circular:** «ابلاغ مقررات و ضوابط اجرایی مربوط به هزینه
  استهلاک دارایی ها و هزینه های تأسیس به انضمام جداول دارایی های استهلاک
  پذیر»
- **Two attachments downloaded, both served directly from
  `regulation.tax.gov.ir`** (same host as the document page — this is the
  tax administration's own site, not a mirror):
  1. **Regulation text** (21 articles, 4 notes): `https://regulation.tax.gov.ir/uploads/30e84acffd542c002d1459fe5a33b88e.pdf`
     — saved locally as `fehrest.pdf` in the job tmp dir (never committed).
     4 pages. Signed **علی طیب‌نیا، وزیر امور اقتصادی و دارایی** (Minister of
     Economic Affairs and Finance Ali Tayebnia).
     sha256: `9ddb32fa6926eef163cfde9f86401e3777b70bd3cfb2979ce55b1c3105180dba`
  2. **The asset/rate table itself** — «فهرست دارائی های استهلاک پذیر موضوع
     ماده ۱۴۹ قانون مالیات های مستقیم اصلاحی مصوب ۱۳۹۴/۰۴/۳۱»:
     `https://regulation.tax.gov.ir/uploads/664932b4271069de5deb1264840e4429.pdf`
     — saved locally as `vazir16199.pdf`. 14 pages (page 1 = index of the 25
     groups; pages 2–14 = the 13-page table itself, exactly as the regulation
     text says: «جداول دارایی های استهلاک پذیر در قالب ۲۵ گروه و ۱۳ صفحه»).
     sha256: `9423185d1430da0819e6e166137ad6d43f08a04ed55e8c3a53c09fb483ff535d`
  **This is the file `table.csv` is transcribed from.** Neither PDF is
  committed to the repo per the card's instruction — only this record of
  where to re-fetch them and their hashes.
- **Retrieved:** 1405/07/29 (2026-10-20), direct `curl` from this station —
  `regulation.tax.gov.ir` is directly reachable (not blocked). `inta.tax.gov.ir`
  (the host a secondary source linked for the same files) timed out
  repeatedly from this station; `regulation.tax.gov.ir` is the Tax
  Administration's own official regulation registry and was used instead,
  with no loss of provenance — it names the same circular number, date, and
  issuing authority, and serves the identical attachments.
- **Legal basis / version:** ماده ۱۴۹ اصلاحی قانون مالیات‌های مستقیم, مصوب
  **۱۳۹۴/۰۴/۳۱** (as printed on both PDFs' headers — not ۱۳۹۵/۰۴/۳۱ as one
  secondary accounting-firm page mistyped it). The regulation's proposal
  letter from the tax organization is شماره ۲۰۰/۱۶۱۹۹ مورخ ۱۳۹۵/۱۰/۱۱.
- **Effective date:** Article 21 of the regulation: applies to legal entities
  and business owners under ماده ۹۵ قانون مالیات‌های مستقیم whose fiscal year
  starts on or after **۱۳۹۵/۰۱/۰۱**. No later amendment was found that
  replaces the table wholesale; a search of the same registry for «استهلاک»
  (title-only, 37 hits) surfaced later item-level amendments (e.g. a 2021
  correction to a sub-note of article 17, and a 2018 addition of a note 17 to
  the group-20 petrochemical footnotes) that were **not** in scope of this
  card — card 26 transcribes the table as this circular states it; amendments
  to individual notes are a card-27/28 concern if material.

## How to read the table (confirmed by rendering pages, not assumed)

The table has two numeric columns to the left of the description column:
**«روش مستقیم (مدت/سال)»** (straight-line, in years) on the outer-left, and
**«مانده نزولی (نرخ)»** (declining-balance, as a percentage) immediately to
its right (both left of the description, which is the widest column on the
right in this RTL layout). Printed digits are Eastern Arabic-Indic
(۰–۹); all numeric CSV columns below are converted to ASCII.

🔴 **Column position was verified by cropping and re-rendering at 300dpi with
the header row included, not by eye on a thumbnail.** This caught a real
transcription error during this session: group 7 section ب (تأسیسات
فرودگاهی) looks, at normal reading size, like it has one plain numeric column
per row — but at 300dpi with the header visible, every one of its values (15,
12, 18, 20, 15, 10, 20, 15) is printed under «مانده نزولی (نرخ)», i.e. all of
section ب is **DECLINING_BALANCE**, not STRAIGHT_LINE. Groups 8, 11, 12, 13,
18, 21(ج) mix both methods *within the same group*, sometimes within the same
numbered item's sub-rows (group 8 item 2: sub-item ج is SL while الف/ب are
DB). This is the single easiest mistake to make transcribing this table.

## Row-count per group (groups transcribed so far)

| Group | Title | Rows in CSV |
|---|---|---|
| 1 | صنایع مواد غذایی و آشامیدنی و خدمات وابسته | 4 |
| 2 | صنایع نساجی، چرم، پوشاک و خدمات وابسته | 1 |
| 3 | صنایع سلولزی، کاغذی، چوبی و خدمات وابسته | 2 |
| 4 | صنایع لوازم خانگی و خدمات وابسته | 2 |
| 5 | ماشین های اداری، چاپ، تکثیر و خدمات وابسته | 4 |
| 6 | صنایع تولید شیشه، چینی و خدمات وابسته | 3 |
| 7 | ماشین آلات و تاسیسات ساختمانی، راهسازی، راهداری، تأسیسات فرودگاهی و خدمات وابسته | 13 (4 بخش الف + 9 بخش ب) |
| 8 | ساختمان ها و راهها | 7 |
| 9 | صنایع برق و الکترونیک | 3 |
| 10 | صنایع مخابرات | 2 |
| 11 | صنایع آبرسانی و تصفیه آب و فاضلاب | 4 |
| 12 | صنایع فلزی، فولادسازی و ذوب فلزات | 16 |
| 13 | صنایع حمل و نقل و وسائط نقلیه | 10 (شامل یک ردیف تذکر زیر ردیف ۴) |
| 14 | صنایع تولید محصولات لاستیکی و پلاستیکی | 4 |
| **جمع تا اینجا** | | **74** |
| 15–25 | (باقی‌مانده) | در دست انجام |

## Interpretations required so far (groups 1–14)

1. **Full-year-1 expensing rows have no real SL/DB rate** (group 1 row 4 —
   grindstones; group 5 row 4 — printing-press type/cliché; group 6 row 3 —
   glass-industry molds; group 7 الف-4 — construction/cement molds; group 12
   rows 13–14 — foundry molds and tools; group 14 row 4 — plastic molds). The
   source says these are expensed in the year of use, not depreciated over a
   schedule. The acceptance test requires `method` to be one of the two
   enum values for every row, so these carry `method=STRAIGHT_LINE` as a
   **procedural placeholder** — the `note` column states explicitly that this
   is not a real SL rate and quotes the source's actual rule. Card 28, which
   turns this into a migration/seed, should treat these specially (e.g. as a
   `note`-only reference row with no real schedule), not as ordinary
   10-or-whatever-year SL rows.
2. **Single-item groups print no row number** (group 2, group 16 — not yet
   reached). Assigned `rowNo=1` by convention.
3. **A merged two-line description under one shared rate** (group 7 الف-2):
   the source prints "ماشین آلات تولید انواع لوازم... ساختمانها" immediately
   followed by "انواع لوازم... ساختمانها" as a second line, both inside the
   same bordered cell against a single "۱۰". Read as one row with the full
   two-line text concatenated, not two rows — noted in the row's `note`.
4. **Subsection letters (الف/ب/ج) inside a group are not part of `groupNo`.**
   Group 7 has بخش الف (construction/road machinery) and بخش ب (airport
   facilities) under one group number; group 8's items 1 and 2 each have
   their own الف/ب/ج sub-rates. Encoded as a compound `rowNo`
   (`الف-1`, `ب-3-2`, `1-الف`, `2-ج`, etc.) reflecting exactly what is
   printed, with the subsection name repeated in `assetTitle` in `[...]`
   brackets the first time it appears, per the card's "exactly as printed"
   instruction for `rowNo`.
5. **A footnote inside item 4 of group 13** gives taxis, "taxi-bar" and
   pickup-vans ("تاکسی، تاکسی بار و وانت بار") an explicit 4-year life instead
   of the item's own 6 years. Recorded as a second row (`rowNo = 4-تذکر`)
   rather than folded into a note with no numeric value, since it has its
   own real, printed number — losing it to a text-only note would make it
   unfindable later.

## Interpretations required (groups 15–25)

(to be filled in as remaining groups are transcribed)
