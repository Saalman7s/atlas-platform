# Source — Article 149 depreciation table (جدول استهلاکات موضوع ماده ۱۴۹)

All 25 groups transcribed. 170 rows total.

## Official source

- **Document:** بخشنامه (circular) شماره **200/95/78**, صادره توسط «رئیس کل
  سازمان امور مالیاتی کشور» (Director-General, Iranian National Tax
  Administration), تاریخ **1395/11/04**, status on the registry: «معتبر
  (دائمی)» (in force, permanent).
- **Found via:** `https://regulation.tax.gov.ir/` («سامانه جامع مقررات
  مالیاتی» — the Tax Administration's own official regulation/circular
  registry; the preferred source named in the card). Document page:
  `https://regulation.tax.gov.ir/lwvi?lid=txs5000085137&ty=mq`
- **Title on the circular:** «ابلاغ مقررات و ضوابط اجرایی مربوط به هزینه
  استهلاک دارایی ها و هزینه های تأسیس به انضمام جداول دارایی های استهلاک
  پذیر»
- **Two attachments downloaded, both served directly from
  `regulation.tax.gov.ir`** (same host as the document page — this is the
  Tax Administration's own site, not a third-party mirror):
  1. **Regulation text** (21 articles, 4 notes): `https://regulation.tax.gov.ir/uploads/30e84acffd542c002d1459fe5a33b88e.pdf`
     4 pages. Signed **علی طیب‌نیا، وزیر امور اقتصادی و دارایی** (Minister of
     Economic Affairs and Finance Ali Tayebnia).
     sha256: `9ddb32fa6926eef163cfde9f86401e3777b70bd3cfb2979ce55b1c3105180dba`
  2. **The asset/rate table itself** — «فهرست دارائی های استهلاک پذیر موضوع
     ماده ۱۴۹ قانون مالیات های مستقیم اصلاحی مصوب ۱۳۹۴/۰۴/۳۱»:
     `https://regulation.tax.gov.ir/uploads/664932b4271069de5deb1264840e4429.pdf`
     14 pages (page 1 = index of the 25 groups; pages 2–14 = the 13-page
     table itself, exactly as the regulation text says: «جداول دارایی های
     استهلاک پذیر در قالب ۲۵ گروه و ۱۳ صفحه»). **`table.csv` is transcribed
     from this file, page by page, at 300dpi.**
     sha256: `9423185d1430da0819e6e166137ad6d43f08a04ed55e8c3a53c09fb483ff535d`
  Neither PDF is committed to the repo per the card's instruction — only
  this record of where to re-fetch them and their hashes.
- **Retrieved:** 1405/07/29 (2026-10-20), direct `curl` from this station.
  `inta.tax.gov.ir` (the host a secondary source — `arvandmoshaver.com` —
  linked for the same attachments, under path `/public/loadfile/default/...`)
  **timed out repeatedly** (`curl: (28) Connection timed out`, three
  attempts, 20–90s timeouts, both via `curl` and via the WebFetch tool) —
  reported per the card's instruction to report exactly what was tried
  rather than substitute a secondary source. `regulation.tax.gov.ir` (also
  `*.tax.gov.ir`, so still the primary tax-administration domain the card
  names first) answered immediately and serves the identical circular
  number/date/issuing-authority and the identical two attachments, so it was
  used as the actual download path.
- **Version / approval date:** ماده ۱۴۹ اصلاحی قانون مالیات‌های مستقیم, مصوب
  **۱۳۹۴/۰۴/۳۱** — printed on both PDFs' own headers. (One secondary
  accounting-firm page found during search mistyped this as ۱۳۹۵/۰۴/۳۱; the
  two official PDFs agree with each other and with the law's well-documented
  amendment date, so ۱۳۹۴/۰۴/۳۱ is correct, confirming the card's own belief.)
  The regulation itself (the 21-article rules + the attached table) was
  proposed by the tax organization under شماره ۲۰۰/۱۶۱۹۹ مورخ ۱۳۹۵/۱۰/۱۱ and
  signed by the minister; the circular publishing it is 200/95/78 dated
  1395/11/04.
- **Effective date:** Article 21 of the regulation text: applies to legal
  entities and business owners under ماده ۹۵ قانون مالیات‌های مستقیم whose
  fiscal year starts on or after **۱۳۹۵/۰۱/۰۱**.
- **No later amendment supersedes the whole table.** A title-only search of
  the same registry for «استهلاک» (37 hits, `act=mq`, `textin=s281010103`)
  surfaced several **item-level** amendments after 1395/11/04 (e.g. «اصلاح
  بند (3) بخشنامه شماره 200/1403/39»، «اصلاح تبصره ماده 17»، «الحاق تبصره ۱۷
  به بخش تذکرات ذیل جدول استهلاک مالیاتی»، «اصلاحیه جدول استهلاکات دارائیهای
  قابل استهلاک گروه ۲۰») — these amend specific notes/sub-items, not the
  base 25-group/170-row table transcribed here. Reconciling those targeted
  amendments against this table is out of scope for this card (it is what
  card 27's independent audit, and any future update card, would do); this
  file and the row list below describe the **base table as the 200/95/78
  circular itself prints it**, not as amended by later item-level circulars.

## How to read the table (confirmed by rendering pages, not assumed)

The table has two numeric columns to the left of the description column:
**«روش مستقیم (مدت/سال)»** (straight-line, in years) on the outer-left, and
**«مانده نزولی (نرخ)»** (declining-balance, as a percentage) immediately to
its right (both left of the description, which is the widest column, on the
right, in this RTL layout). Printed digits are Eastern Arabic-Indic (۰–۹);
all numeric CSV columns here are converted to ASCII; Persian text in
`groupTitle`/`assetTitle`/`note` is left as printed.

🔴 **Column position was verified by cropping and re-rendering each page at
300dpi with the header row included, not by eye on a thumbnail.** This
caught a real transcription error during this session: group 7 section ب
(تأسیسات فرودگاهی) looks, at normal reading size, like it has one plain
numeric column per row — but at 300dpi with the header visible, every one of
its values (15, 12, 18, 20, 15, 10, 20, 15) is printed under «مانده نزولی
(نرخ)», i.e. all of section ب is **DECLINING_BALANCE**, not
**STRAIGHT_LINE**. Groups 8, 11, 12, 13, 18, 21(بخش ج), 23 mix both methods
*within the same group* — sometimes within the same numbered item's own
sub-rows (group 8 item 2: sub-item ج is SL while sub-items الف/ب are DB).
This single-column-position check is the easiest mistake to make
transcribing this table, and is exactly why the card asks to check digits
and layout against the rendered page rather than trust a quick read.

## Row count per group (170 rows total)

| Group | Title | Rows |
|---|---|---|
| 1 | صنایع مواد غذایی و آشامیدنی و خدمات وابسته | 4 |
| 2 | صنایع نساجی، چرم، پوشاک و خدمات وابسته | 1 |
| 3 | صنایع سلولزی، کاغذی، چوبی و خدمات وابسته | 2 |
| 4 | صنایع لوازم خانگی و خدمات وابسته | 2 |
| 5 | ماشین های اداری، چاپ، تکثیر و خدمات وابسته | 4 |
| 6 | صنایع تولید شیشه، چینی و خدمات وابسته | 3 |
| 7 | ماشین آلات و تاسیسات ساختمانی، راهسازی، راهداری، تأسیسات فرودگاهی و خدمات وابسته | 12 |
| 8 | ساختمان ها و راهها | 7 |
| 9 | صنایع برق و الکترونیک | 3 |
| 10 | صنایع مخابرات | 2 |
| 11 | صنایع آبرسانی و تصفیه آب و فاضلاب | 4 |
| 12 | صنایع فلزی، فولادسازی و ذوب فلزات | 16 |
| 13 | صنایع حمل و نقل و وسائط نقلیه | 10 |
| 14 | صنایع تولید محصولات لاستیکی و پلاستیکی | 4 |
| 15 | صنایع تولید ماشین آلات بخش کشاورزی، دامداری، مرغداری و آبزیان | 4 |
| 16 | صنایع ماشین سازی | 1 |
| 17 | ماشین آلات بخش معدن | 3 |
| 18 | صنایع دارویی، بهداشتی، آزمایشگاهی و پزشکی | 4 |
| 19 | صنایع شیمیایی | 4 |
| 20 | صنایع نفت، گاز و پتروشیمی | 7 |
| 21 | دارائیهای صنایع آب، برق و اتمی | 41 |
| 22 | دارائیهای زیستی مولد | 5 |
| 23 | صنایع مشترک و تجهیزات خدمات و پشتیبانی | 7 |
| 24 | صنایع متفرقه | 13 |
| 25 | امتیازات و حقوق مالی (دارایی های نامشهود) | 7 |
| **جمع** | | **170** |

Groups 1–24 are «دارایی های مشهود» (tangible); group 25 is «دارایی های
نامشهود» (intangible) — the source itself marks this split with its own
section header between groups 24 and 25, kept as a fact about the source
rather than a CSV column, since every card-spec column (`groupNo`,
`groupTitle`, …) already identifies group 25 uniquely.

## Interpretations — every place a judgement call was made

1. **"Full year-1 write-off" rows have no real SL/DB rate, but the CSV
   schema (and the card's acceptance test) requires `method` to be one of
   the two enum values for every row.** Ten rows fall in this category:
   group 1 row 4 (grindstones), group 5 row 4 (printing-press type/cliché),
   group 6 row 3 (glass-industry molds and firebrick), group 7 الف-4
   (construction/cement molds), group 12 rows 13–14 (foundry molds and
   tools), group 14 row 4 (plastic molds), group 21 الف-6 (dams, see #6
   below), group 25 rows 1-1, 1-2, 1-3, 3, 4 (see #7 below). Each carries
   `method=STRAIGHT_LINE` as a **procedural placeholder only** — the `note`
   column quotes the source's actual rule (full expensing in the year of
   use, a usage ratio, a contract-length ratio, or a 5-year *ceiling*) and
   says explicitly that `method=SL` is not a real printed rate. **Card 28
   should not treat these as ordinary SL rows** when turning this into a
   seed/migration; each needs its own handling matching its `note`.
2. **Single-item groups print no row number** (group 2, group 16). Assigned
   `rowNo=1` by convention, stated here so it is not mistaken for a
   transcription gap.
3. **A merged two-line description under one shared rate** (group 7 الف-2):
   the source prints "ماشین آلات تولید انواع لوازم... ساختمانها" immediately
   followed by a second, very similar line, "انواع لوازم... ساختمانها",
   inside the same bordered cell against a single "۱۰". Read as one row with
   both lines concatenated with `/`, not split into two rows — flagged in
   the row's own `note`.
4. **Subsection letters (الف/ب/ج) inside a group are not part of
   `groupNo`.** Group 7 has بخش الف (construction/road machinery) and بخش ب
   (airport facilities); group 8's items 1 and 2 each have their own
   الف/ب/ج sub-rates; group 21 has بخش الف (water), ب (electricity), ج
   (atomic). Encoded as a compound `rowNo` (`الف-1`, `ب-3-2`, `1-الف`,
   `2-ج`, `ب-1-1`, …) reflecting exactly what is printed, with the
   subsection name repeated in `assetTitle` in `[...]` brackets the first
   time it appears in a run of rows, per the card's "exactly as printed"
   instruction for `rowNo`.
5. **A footnote with its own printed number, not a text-only aside, gets
   its own row** rather than being folded into a `note` with empty numeric
   columns (which would make a real number unfindable later):
   - Group 13 row "4-تذکر": the source gives taxis/"taxi-bar"/pickup vans
     («تاکسی، تاکسی بار و وانت بار») an explicit 4-year life instead of
     item 4's own 6 years, printed as a footnote line directly under item 4.
   - Group 18 row "3-تذکر": a CT-scan tube («تیوب سی تی اسکن») gets 3 years
     instead of item 3's own 8 years, printed the same way.
   Both keep the parent item's own row (6 / 8 years respectively) unchanged
   and add a sibling row for the carve-out, so a reader or seed script sees
   both numbers rather than one overwriting the other's meaning.
6. **Group 21 الف-6 (dams, «سدها») prints a range, not a single number: ۳۵
   تا ۱۰۰ سال** ("35-100" printed in the روش مستقیم column), with
   accompanying text saying the real figure is set per-dam by a named
   engineering/ministry process. `usefulLifeYears` is left empty (per the
   card's own rule for rows the source gives "in another form") and the
   range plus the determination text are both preserved in `note` — losing
   either the range or the process description would make the row
   misleading in opposite directions (either "no data" or "a fixed 35/100").
7. **Group 25 (intangibles) item 1 has three sub-cases with no printed
   number at all** (rows 1-1, 1-2, 1-3 — amortized by output ratio, by
   contract length, or expensed in full the year it's paid, respectively),
   and a fourth, "در سایر شرایط" (row 1-4), which is the one sub-case that
   does carry a plain number (2 years) and is transcribed normally. Row 4
   (capitalized intangible-development costs) prints "حداکثر تا پنج سال"
   (**at most** five years) — a ceiling, not a fixed term — so, like الف-6
   above, `usefulLifeYears` is left empty with the ceiling recorded in
   `note` rather than silently rounded down to a plain "5".
8. **Group 17's two "تبصره" paragraphs (mine-exploration-cost depreciation
   procedure, under item 3) are regulatory text, not table rows** — they
   describe *how* to compute the depreciable base for capitalized mine
   exploration costs (a multi-step procedure referencing adjacent articles
   of the law), not a `(group, rate/years)` pair. Deliberately **not**
   transcribed as a CSV row; noted here instead so card 27's audit knows why
   that text has no corresponding row.
9. **Group 17 item 1's own in-cell footnote is an exclusion, not a
   different rate**: "تذکر: استهلاک کامیون های حمل مواد معدنی که منحصراً..."
   says certain mine-only haul trucks are **outside** these rules entirely
   (no rate is given for them here at all), unlike the group 13/18 carve-outs
   above which give an alternate *number*. Kept in item 1's own `note`
   rather than as a sibling row, since there is no second number to record.

## Acceptance test

```bash
python3 -I -c "import csv,sys; r=list(csv.DictReader(open('docs/bazaar/features/data/article-149/table.csv',encoding='utf-8'))); print(len(r)); assert all(x['method'] in ('DECLINING_BALANCE','STRAIGHT_LINE') for x in r); assert all(bool(x['ratePercent'])!=bool(x['usefulLifeYears']) or x['note'] for x in r)"
```
Prints `170`, raises no assertion.
