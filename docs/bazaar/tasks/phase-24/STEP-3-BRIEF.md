# BRIEF — bazaar / phase 24, **step 3: the report engine**

> Written by manager session `BZR-M6`, 1405/07/09, as the input to the `impl-architect`
> session that writes `STEP-3-PACK.md`.
> Reader: the architect. English by policy (`docs/core/playbook/LANGUAGE.md`).
> Prior state: [`HANDOFF.md`](./HANDOFF.md) — steps 1 and 2 complete, `main` green.

## 1. Scope, and where it comes from

Step 3 was **not invented by this session**. It is fixed by the spec's own implementation
order — [`accounting-suite.md`](../../features/accounting-suite.md) §۹, row ۳:

> **`ReportDefinition` + ۲/۴/۶-column trial balance at three levels + Excel and PDF.**
> "زیرساخت گزارش، نه یک گزارش. هرچه بعد از این می‌آید رویش سوار می‌شود."

Saeed, 1405/07/09, confirmed the plan is followed as written: the goal is the complete
accounting module across all ten steps, in that order.

So step 3 delivers, in one sentence: **a generic report mechanism, plus exactly one real
report built on it — the trial balance — plus Excel and PDF output.**

### 1-1. §۴-۱ is the non-negotiable constraint of this step

[`accounting-suite.md`](../../features/accounting-suite.md) §۴-۱ — "a report is an
**entity**, not a page". The failure mode this step exists to prevent is 150 hand-written
report pages. Concretely, the architect must make the pack produce:

- a **`ReportDefinition`** entity (stored report: its parameters, its columns, its grouping,
  its owner/organization scope) — not a hard-coded page per report;
- **one** rendering surface that reads a definition and runs it;
- **one** export path (Excel, PDF) shared by every report, not per-report export code;
- the trial balance expressed **as a definition**, proving the mechanism carries a real
  report. If the trial balance needs code the mechanism cannot express, that is a finding
  worth a decision, not a reason to hand-write the page.

### 1-2. The trial balance, concretely

"۲/۴/۶ ستونی در سه سطح" means, in Iranian practice:
- **2-column**: بدهکار / بستانکار (turnover only)
- **4-column**: گردش بدهکار/بستانکار + مانده بدهکار/بستانکار
- **6-column**: مانده ابتدای دوره (بد/بس) + گردش (بد/بس) + مانده پایان دوره (بد/بس)
- **three levels**: کل (2-digit) · معین (4-digit) · تفصیلی — matching the existing account
  code widths already implemented in step 1.

The architect decides how much of the six-column variant step 3 can honestly carry: the
opening-balance columns depend on there being a period concept to open from, and period
closing is **step 8**. State the answer as a numbered decision either way — do not leave it
implicit.

## 2. Carried forward from steps 1–2 — must appear in the pack

These are settled decisions, not open questions. Do not re-derive them.

1. 🔴 **ت۳۱ — the ledger's base unit is RIAL.** Every report, every column header, every
   Excel sheet and every PDF must state its unit. A number whose unit is ambiguous in an
   exported file is how a ×10 error escapes into a legal document. The toman→rial boundary
   itself is **step 4**'s (`PostingRule`), not this step's — but this step is where the
   numbers first become visible to a human, so it is also the first place a wrong unit would
   have been caught. Say so in the cards.
2. 🔴 **ت۲۵ — every query carries both `organizationId` and `bookSetId`**, side by side,
   never one instead of the other. Rule 7 of §۴. A report engine is exactly the place where
   a forgotten tenant filter shows another organization's rows. The generic query path must
   make this structurally impossible, not merely remembered per report.
3. **ت۱۸ — amounts are `BigInt`**, and `JSON.stringify` throws on `BigInt`. Every report API
   boundary converts to `string`. Excel export additionally needs a real numeric cell, not a
   string, or the accountant cannot sum a column — the architect must say how.
4. **ت۳۲ — never write a `bigint` literal (`100n`)**; the app targets `ES2017`. `BigInt(100)`.
5. **ت۲۹/ت۳۰ — entry status.** A trial balance has to say which statuses it includes.
   `DRAFT` entries in a trial balance would be wrong; excluding `FINALIZED`-only would make it
   useless mid-period. This is a decision the pack must make explicitly.
6. **ت۱۶ — `AccountNature` is five-valued** and its severity comes from the single pure
   function `natureSeverity` in `apps/bazaar/lib/accounting/nature.ts`. The spec says
   `DEBIT`/`CREDIT` natures are a **report-level warning** ("فقط در گزارش"). Step 3 is the
   step that finally has a report to put that warning in. → see §3 item 2.
7. **§۴-۲ — fixed logic, flexible presentation.** Anything an installation might want to see
   differently is a display setting, never a second stored shape.

## 3. Tidy-up of earlier steps to fold into this step

Saeed, 1405/07/09: each phase carries forward the previous one's loose ends and closes what
its context allows; the rest moves on again. Step 3's inherited list is short:

1. **Stale coding name in a comment** — `apps/bazaar/lib/accounting/account-code.ts` **line 17**,
   the docstring `/** نسخهٔ «استاندارد ایران» (تدبیر / سازمان حسابرسی) — ... */`, still carries
   the pre-ت۱۵ name. It was outside cards 19 and 20's ownership. One-line `impl-chore`; it is a
   comment, nothing breaks, but it keeps a retired name alive in code.
   🔴 **That one docstring only.** Manager-verified 1405/07/09: the word appears in six other
   places (`types.ts` line 15, `default-coding/index.ts` line 5, `default-coding/iran-standard.ts`
   line 5, `account-code.ts` line 7, and two test files) where it is **provenance, not a label** —
   "these widths came from a real installation's output" is a true statement and stays. Do not
   widen this into a repo-wide rename.
2. **The `WARN` half of ت۱۶ has no consumer.** `natureSeverity` returns `WARN` for
   `DEBIT`/`CREDIT`, `BLOCK` is wired into the API (`422`), and `WARN` is specified as
   "report only" — which did not exist until now. If the architect can place it in the trial
   balance cheaply (flag accounts whose balance sits on the wrong side of their nature), that
   closes a genuine dangling end from step 2. If it is not cheap, carry it forward explicitly
   rather than silently.
3. **Ledger row.** `bazaar/accounting-ledger` is at **L2 / local**. Not this step's job to
   raise — the Playwright card in phase 25 is what closes L3 — but the pack should not claim
   otherwise.

## 4. Traps that cost real cards in step 2 — design the pack against them

- 🔴 **ت۲۷ — the ownerless seam.** Card A builds a component, card B owns its consumer but was
  written before that component existed; both cards pass, `tsc` is clean, and the feature does
  not exist for the user. This happened **three times** in one step and cost two repair cards
  (21, 22). A report engine is seam-dense by nature: definition → runner → renderer → export →
  menu entry. **Every card that produces something another card must mount gets its mounting
  named in an acceptance row owned by someone.** Either widen the consumer card's ownership or
  put the seam in its own card from the start — but never leave it unowned.
- **Prove a negative by showing the path is absent** (ت۱۶ of PITFALLS), not by comparing two
  sample outputs.
- **`impl-worker-contract` §6.0 — commit before running the acceptance test.** Three workers
  in a row lost finished work to a turn limit in step 2.
- **Trap ۱۰ — a column that misses the migration is irreversible** once real rows exist.
  `ReportDefinition` is a new table, so this is less sharp than in step 2, but the architect
  should still ask what a stored definition will need at step 8 (financial statements are the
  next thing to be expressed as definitions) before freezing its shape.

## 5. Environment and fixtures

`PACK.md` §"محیط اجرا" (items 1–5) and [`STEP-2-PACK.md`](./STEP-2-PACK.md)'s live-fixture
section are both still valid and must be read before any card. The delta a report card cares
about:

- Org `80727180-0da7-48c8-bcf6-b1e34a90a013` (لوازم‌التحریر نمونه) — **365** accounts now,
  364 of them original. A card needing "exactly 364" filters
  `WHERE "createdAt" < '2026-09-27'`, never `count(*) = 364`. This is the only organization
  with a real account tree, so it is where a trial balance is actually provable.
- **9 journal entries** exist there as of 1405/07/09 (manager-verified with `psql`; the step-2
  handoff says 8 — one more has appeared and that is fine). All balanced, three reversals, at
  least one line carrying `costCenterId`. 3 cost centers: `287eb3bc` · `8d272761` · `95e7cc3c`.
  ⚠️ **Nine entries is a thin trial balance.** If a card needs more coverage it creates its
  own entries through the step-2 API — it does **not** wipe or reshape existing data.
- Org `f9cd248a-92cf-4594-9d56-eda52ffe7a48` (آوین) has 3 book sets + fiscal years — the only
  place rule 7 (a report must not show another book set's rows) is provable.
- **Dev data is never wiped** (Saeed, 1405/07/07). A card needing a blank slate makes a new
  organization.
- Logins: [`DEV_LOGINS.md`](../../DEV_LOGINS.md). Six accounts, with passwords and conventions.
  **Do not go discover the password.**
- Bring up by app name: `docker compose -f docker-compose.dev.yml up -d bazaar`. ⚠️ Check `db`
  **separately** — there is a recorded case of the app answering on `3007` while `db` was down.
  Do not stop `bazaar` or `kalapix` afterwards (rule 2 of `~/projects/AGENTS.md`).

## 6. Pack format — the architect must use the new one

`docs/core/ops/IMPLEMENTATION_MANAGEMENT.md` §۴, rewritten 1405/07/07–08:

- **one file per card** at `docs/bazaar/tasks/phase-24/cards/NN.md`; `STEP-3-PACK.md` keeps
  only the shared header plus the ownership/status table.
- **cards in English**, Persian only where it is data. Measured: 1.52× tokens per character.
- **cards never restate the worker contract** — point at it.
- **status-table rows anchor on the card's file link, not its number** — the number recurs in
  every acceptance table and a naive match corrupted a card-15 acceptance row in step 2.
- **card numbering continues from 23** (1–11 = step 1, 12–22 = step 2).
- **decision numbering continues from ت۳۳** (ت۱–ت۳۲ are taken and are not re-derived).
- Ownership is **file-level, not folder-level**, and cards sharing a folder go in separate
  waves.

## 7. ت۳۳ — Excel and PDF live in `packages/core/export`, not in bazaar

**Saeed's decision, 1405/07/09 (session `BZR-M6`), answering س۲ — which closes it. This is the
first new decision of step 3, so the architect's own decisions start at ت۳۴.**

The spec asks for both Excel and PDF. The question was where they are built, and it was a
platform-shaped question rather than a card-shaped one: a new xlsx or PDF dependency added
inside `apps/bazaar` becomes the platform's default by precedent, and the next app that needs
an export builds its own copy.

**The answer: a new `packages/core/export` package.** Concretely:

- the **xlsx writer** goes there, next to `packages/core/excel-import` — which is import-only
  today, and which already proves an xlsx dependency lives inside `packages/core`;
- **PDF goes through the existing `packages/core/print` browser path** (`PrintButton`,
  `PrintDocument`), so step 3 adds **no new PDF dependency** anywhere. `apps/bazaar`'s
  existing `pdf-lib` is for *reading* invoice PDFs and is not repurposed for this.

Why, in one line: etebar, payroll and وکالت‌خانه all want a report export too, and this is
exactly the per-app duplication the platform's DRY rule exists to prevent — "make the shared
component generic over what varies, don't default to per-app copies".

⚠️ **What this does not mean.** `packages/core/export` is a **mechanism**, not a place to put
accounting knowledge. Nothing about trial balances, accounts, rial, or Jalali fiscal periods
belongs in it — it takes a generic tabular result plus column metadata and produces a file.
If a card finds itself importing anything accounting-shaped into the package, the design is
wrong and that is a finding worth reporting, not a thing to push through. Equally, remember
that a shared package must not import app-local `@/*` aliases (repo `AGENTS.md`).

⚠️ **The `BigInt` consequence is sharpest here** (ت۱۸): an amount must land in the xlsx as a
**real numeric cell**, not as a string, or the accountant cannot sum a column — and that is the
single most likely way this export is judged useless on first contact. The architect says how.

⚠️ And ت۳۱ again: the unit is **rial**, and every exported sheet and printed page states it.

**This is still one isolated module.** Keep the seam: the report engine, the runner and the
trial balance must not know which file format exists on the other side of it.

---

## 8. Repo reconnaissance — done for you, do not repeat it

`./scripts/ops/ledger.sh best reports` returns **`unknown`** — the maturity ledger has no row
for reporting at all, so there is no ledger-blessed copy reference for this step. The manager
sent an `impl-scout` instead of guessing one. Findings, 1405/07/09 (worker report; the `1`/`5`
rows below were re-verified by the manager against the files):

| question | answer |
|---|---|
| A generic report framework anywhere in the repo? | **No.** Every report and every export found is a one-off. `apps/mizban/app/dashboard/reports/` is the closest thing to a parameterised tabular report; it is still a hand-written page. **There is nothing to copy for §۴-۱ — this step builds the first one.** |
| `packages/core/print/` | `PrintButton`, `PrintDocument` (`src/index.ts`). Print only — no file export. |
| `packages/core/excel-import/` | xlsx **import** + analyzer (`src/index.ts`). **Import only, no export** — but it proves an `xlsx` dependency already exists inside `packages/core`. |
| A PDF generator in `packages/core`? | **None.** |
| Shared table | `packages/core/ui` exports `DataGrid`, `DataGridPagination`, `DataGridColumnFilter`, `Table`. This is what a report renderer consumes — do not write a new table. |
| `apps/bazaar` today | `app/(protected)/reports/hooks/use-report-summary.ts` (a hook, no report page behind it) · `components/shift-report.tsx` · `lib/pdf-invoice/` (PDF **reading**). ⚠️ **`app/(protected)/reports/` already exists** — the architect must look at what is there before claiming the route, and the pack must say whether step 3 extends it or sits beside it. |
| bazaar dependencies | has **`pdf-lib`**; has **no `xlsx`**. |
| `ReportDefinition` model anywhere | **Does not exist** in any schema under `packages/core/database/prisma/`. This step creates it. |

### What §8 meant for س۲ — now closed

The three options this reconnaissance produced were: **(a)** a new `packages/core/export` plus
PDF through `packages/core/print`; **(b)** bazaar-local xlsx plus server-side `pdf-lib`;
**(c)** defer both exports to a later step. **Saeed chose (a)** — see ت۳۳ in §7 above, which is
binding. Recorded here so a later session can see what was weighed, not so it can be reopened.
