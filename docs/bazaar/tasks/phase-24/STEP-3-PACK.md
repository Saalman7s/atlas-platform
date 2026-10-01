# PACK — bazaar / phase 24, **step 3: the report engine**

> Input: [`STEP-3-BRIEF.md`](./STEP-3-BRIEF.md) (scope, carried-forward ت۱۶–ت۳۳, tidy-up list, traps)
> · step 1 pack: [`PACK.md`](./PACK.md) · step 2 pack: [`STEP-2-PACK.md`](./STEP-2-PACK.md) · live state: [`HANDOFF.md`](./HANDOFF.md)
> spec: [`accounting-suite.md`](../../features/accounting-suite.md) §۴-۱ (a report is an entity, not a page) · §۴-۲ (fixed logic, flexible presentation) · §۲-۲ (entry and books) · §۹ row ۳ (this step's mandate)
> Written by the `impl-architect` session dispatched by manager **`BZR-M6`**, 1405/07/09.
> **Copy reference for this step: `apps/bazaar` itself — step 2's cards 15/16/17.** There is no
> generic report framework anywhere in the repo (brief §8); this step builds the first one. Route,
> page, hook and pure-test patterns are all alive in this app and are named per card with exact paths.

**Card numbering starts at 23** (1–11 = step 1, 12–22 = step 2). **Decision numbering starts at ت۳۴**
(ت۱–ت۳۳ are taken and are **never re-derived**; ت۳۳ is Saeed's, in the brief §7).

---

## Five rules repeated in every dispatch prompt

Identical to [`PACK.md`](./PACK.md) (top of file). What has cost the most:

1. **Never `git add -A` / `git add .`.** Explicit paths, commit on **`main`**, **no branch** — the
   checkout is shared. `git show --name-only HEAD` after every commit.
2. **You own only your card's paths.** Need a change outside them → `SendMessage` to the owner, not an edit.
3. **No raw `prisma` command inside `apps/bazaar`** — every schema change goes through
   `packages/core/database` and [`DATABASE_MIGRATIONS.md`](../../../core/DATABASE_MIGRATIONS.md).
   `prisma db push` against `bazaar_db` is **forbidden**.
4. **No sample data goes into the database.**
5. **If you can make the implementation stronger than the card says, that is wanted** — an argued,
   reported deviation. A silent one is not.

## Environment

🔴 The pnpm walls inside the container, how to call the Prisma binary directly, the login fixtures and
the organization table are **not repeated here** — [`PACK.md`](./PACK.md) section «محیط اجرا» (items
1–5) is still fully valid and **must be read before starting any card**. Step 3's deltas:

1. 🔴 **Dev data is never wiped** (Saeed, 1405/07/07). Org `80727180-0da7-48c8-bcf6-b1e34a90a013` is the
   only living witness of ت۱۲. A card needing a blank slate **creates a new organization**.
2. **Logins and ids:** [`DEV_LOGINS.md`](../../DEV_LOGINS.md) — six users, passwords, conventions
   (`provider=password`, field `identifier`, cookie `next-auth.session-token`, port `3007`).
   **Do not go discover the password.**
3. **Bring up by app name:** `docker compose -f docker-compose.dev.yml up -d bazaar` (chain: core, db,
   redis, kalapix-api). ⚠️ `db` was found **down** on 1405/07/07 — do not assume it is up. Do **not**
   stop `bazaar` or `kalapix` afterwards (rule 2 of `~/projects/AGENTS.md`).
4. 🔴 **New in step 3 — the `nexus` container is a hard prerequisite of any `pnpm install`.** Verified
   1405/07/09: `docker ps -a --filter name=nexus` → **`Exited (143)`**. The repo `.npmrc` points
   `registry` at `http://localhost:8081/repository/npm/`, nexus is deliberately **outside**
   `docker-compose.dev.yml`, and nothing auto-starts after a reboot — so a card that installs a
   dependency will **stall with no useful error**. Cards [24](./cards/24.md) **and [35](./cards/35.md)** are the only cards in
   this step that run `pnpm` at all; each must start nexus and prove the registry answers before it
   touches `pnpm`. 🔴 **Corrected by `BZR-M11` (1405/07/13):** this item used to say card 24 was the
   only one and that «no other card runs `pnpm install`» — card 35's entire acceptance test *is* a
   `pnpm install --frozen-lockfile`, so the sentence contradicted the card it was written beside.
   ✅ **Measured 1405/07/13: `nexus` is `Up` and the registry root answers `200`** — the `Exited (143)`
   above is `BZR-M8`-era state, not current.

**Fixtures by id, never by description:**

| organization | `organizationId` | login | why a report card takes this one |
|---|---|---|---|
| لوازم‌التحریر نمونه | `80727180-0da7-48c8-bcf6-b1e34a90a013` | `admin@sample.local` (`ADMIN`) | **366 accounts** (364 original — filter `WHERE "createdAt" < '2026-09-27'`, never `count(*) = 364`) and 🔴 **8 journal entries — 6 `DRAFT` + 2 `FINALIZED`** (corrected by `BZR-M10` on 1405/07/07 from `psql`; the «9» this table carried for three sessions is the count across **all** organizations, mislabelled as this one's). At least one line with `costCenterId`. The only place a trial balance is actually provable. Cost centers: `287eb3bc` · `8d272761` · `95e7cc3c` |
| آوین | `f9cd248a-92cf-4594-9d56-eda52ffe7a48` | `faezeh@aaween.local` (`ADMIN`) | 3 book sets + fiscal years — the only place rule 7 (a report must not show another book set's rows) is provable |
| آتیلیس | `abe11c06-8810-49a5-9d5d-c67f387e4bd3` | `op-test@bazaar.local` (`OPERATOR`) | proves `403` and zero books |

⚠️ **`admin@bazaar.aatilis.ir` does not work (`isActive = false`)** — use `op-test@bazaar.local` for `OPERATOR`.
🔴 **Eight entries is a thin trial balance, and thinner than the count suggests — read this before
writing any acceptance row about how many rows or groups a report has.** Measured by `BZR-M10` from
`psql` on 1405/07/07:

| question | answer |
|---|---|
| `JournalEntry` in the sample org | **8** (6 `DRAFT` + 2 `FINALIZED`). Across **all** orgs it is 9 — that is where this pack's old «9» came from |
| distinct accounts carrying movement, **any** status | **3** |
| distinct accounts carrying movement, **excluding `DRAFT`** | **2** |
| therefore, groups in a **correct** دفتر کل under the **default** status set (ت۳۹ excludes `DRAFT`) | 🔴 **2, not 3** |
| groups in a correct دفتر کل with `DRAFT` explicitly included | 3 |

🔴 **«A correct دفتر کل here has 3 groups» — the bold instruction `BZR-M9`'s handoff told every card to
repeat — is only true with `DRAFT` explicitly included, and the default excludes it.** `BZR-M10`
repeated it in a dispatch prompt before measuring; the card-36 worker reported the discrepancy, and
`psql` confirmed the worker. A verifier told «3 groups» will read a correct 2-group report as a defect —
which is the exact failure the note was written to prevent, inverted. **State the status set whenever
you state a row or group count for this fixture.**

⚠️ Also measured: the group count is **insensitive to the date range** — a range matching nothing still
returns 2 groups with a footer of 0, because the ledgers emit a group per account with movement *ever*.
See `BZR-M10`'s log. A card needing more coverage creates its own entries through step 2's API
(`POST /api/journal-entries`) — it never wipes or reshapes existing data.

---

## 🔴 Incremental output — a constraint on every card

**The API session cap is account-wide, clock-based (`resets 4am Asia/Tehran`) and hits without warning.**
It killed a verifier, an architect and this architect's first attempt inside this phase alone. So:

- **Commit early and often.** Skeleton first (empty files / types), then each finished piece.
  What is on disk survives; what is in context does not.
- **Write down each acceptance claim the moment you prove it**, not in the closing report.
- Every `pass:` table below is deliberately **numbered and stepwise** so that a card cut off midway
  still shows how far it was proven.

---

## Ownership / status

Paths are **file-level, not folder-level**. Cards sharing a folder are in different waves.

| # | paths | agent | wave | status | commit |
|---|---|---|---|---|---|
| [23](./cards/23.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `.../migrations/20260929000000_report_definition/**` · `apps/bazaar/prisma/schema.prisma` | impl-build | 1 | ✅ | `207f627f` |
| [24](./cards/24.md) | `packages/core/export/**` · `apps/bazaar/package.json` · `apps/bazaar/next.config.ts` · `pnpm-lock.yaml` | impl-build | 1 | ✅ | `13c0be28` |
| [25](./cards/25.md) | `apps/bazaar/lib/accounting/account-code.ts` (**line 17 only**) · `apps/bazaar/lib/accounting/format.ts` (new) · `apps/bazaar/app/(protected)/accounting/journal-entries/types.ts` (re-export only) | impl-chore | 1 | ✅ | `41b60dbe` · `88f8c392` |
| [26](./cards/26.md) | `apps/bazaar/lib/accounting/report/**` (except the two lines in `catalogue/index.ts` reserved for card 32) | impl-build | 2 | ✅ | `44a62e3f` · `6504fda4` |
| [33](./cards/33.md) | `packages/core/database/prisma/bazaar/schema.prisma` · `.../migrations/20260930000000_report_definition_status/**` · `apps/bazaar/prisma/schema.prisma` · `apps/bazaar/lib/accounting/report-status.ts` | impl-build | 2 | ✅ | `3d635c88` |
| [34](./cards/34.md) | `packages/core/export/src/types.ts` · `.../xlsx-writer.ts` · `.../report-print-view.tsx` | impl-build | 2 | ✅ | `70d00c86` |
| [27](./cards/27.md) | `apps/bazaar/app/api/accounting/reports/route.ts` · `.../reports/[key]/run/route.ts` · `.../reports/shared.ts` | impl-build | 3 | ✅ | `217773f1` |
| [28](./cards/28.md) | `apps/bazaar/components/reports/**` · `apps/bazaar/app/(protected)/accounting/reports/[key]/page.tsx` · `apps/bazaar/hooks/use-report.ts` · ⚠️ **plus one authorized line in `apps/bazaar/package.json`** and the `pnpm-lock.yaml` entry it forced | impl-feature | 4 | ✅ | `32819ee1` · `af032fb1` · `44b4b8d2` |
| [29](./cards/29.md) | `apps/bazaar/app/api/accounting/reports/[key]/export/route.ts` | impl-build | 4 | ✅ | `eb2e5318` |
| [30](./cards/30.md) | `apps/bazaar/app/(protected)/accounting/trial-balance/page.tsx` · `.../trial-balance/components/trial-balance-tabs.tsx` (delete) · `apps/bazaar/config/menu.ts` (**line 65 only**) | impl-feature | 5 | ✅ | `984d09d4` |
| [32](./cards/32.md) | `apps/bazaar/lib/accounting/report/datasets/journal-lines-detail.ts` · `.../catalogue/ledgers.ts` · `.../catalogue/index.ts` (**two reserved lines only**) · `apps/bazaar/app/(protected)/accounting/ledgers/page.tsx` · `.../ledgers/components/ledgers-tabs.tsx` (delete) · `apps/bazaar/config/menu.ts` (**line 64 only**) · ⚠️ **plus 7 authorized lines in `runner.ts`** (see `BZR-M9`'s log) | impl-feature | 6 | ✅ | `e00f23e9` · `29f2e5ef` · `e10fa1bb` · `1cb8e0a6` |
| [35](./cards/35.md) | `pnpm-lock.yaml` (validate, and only regenerate if proven stale) | impl-build | 5, **re-dispatched and closed in 8 by `BZR-M11`** | ✅ **closed, no commit** — the lockfile is valid | the pass is «nothing was wrong», exactly as the card predicted. `Scope: all 49 workspace projects`, `--frozen-lockfile` exit 0, lockfile unmodified, `tsc` clean. Verified by `BZR-M11`, see its log |
| [36](./cards/36.md) | `apps/bazaar/lib/accounting/report/runner.ts` · `types.ts` · `datasets/journal-lines-detail.ts` · `catalogue/ledgers.ts` · `runner.test.ts` | impl-build | 7 | ✅ | `5744ad17` · `44de5803` — **wave 7, `BZR-M10`.** ت۴۹ is now whole; `rollup.ts` untouched |
| [31](./cards/31.md) | none — read-only | impl-verify | 8 | ✅ **closed by `BZR-M11` — pass with two gaps** | row ۲ب **refuted as worded** (substance holds, wording never could); row ۸ب **not provable, structurally**; row ۱۱'s negative half untestable (no `nature='NONE'` account exists). See the log below |

⚠️ **Two rows in this table overlap an earlier row's paths, deliberately and sequentially — read this
before treating it as a bug.** Card [33](./cards/33.md) re-enters the Prisma schema that card
[23](./cards/23.md) created, and card [34](./cards/34.md) re-enters the package card
[24](./cards/24.md) created. **Both earlier cards are closed** (`207f627f`, `13c0be28`), and §۴-۵ says
a closed card does not reopen — so the follow-on work is a new card rather than a second heading on an
old one. Both are strictly **additive** (one `ALTER TABLE ADD COLUMN`; one optional field), and neither
runs concurrently with the card it follows. **Disjointness is a property within a wave**, and it holds:
no two cards in any wave below share a file.

**Wave order and why each wave waits:**

| wave | cards | the wave before it produced |
|---|---|---|
| 1 | 23 · 24 · 25 | — (fully parallel, disjoint paths) |
| 2 | 26 · 33 · 34 | 23's `ReportDefinition` client types, 25's `formatRial`, 24's `@atlas/export`. Three disjoint trees — bazaar `lib/accounting/report/`, the Prisma schema, and `packages/core/export/`. ⚠️ **33 and 26 share no file but do share one `prisma generate`** — 33 says so and coordinates |
| 3 | 27 | 26's runner and registry. 🔴 **33 must be closed first** — card 27 is the first code that ever reads or writes a `ReportDefinition` row, and ت۵۳'s column is only cheap while the table is empty |
| 4 | 28 · 29 | 27's API contract, and **34's watermark** — both consume it (28 on the printed page, 29 in the sheet). 28 and 29 are disjoint: components vs an API route |
| 5 | 30 · 35 | 28's `<ReportView>`. **Card 35 is disjoint from 30** (a lockfile vs a page) and is cheap; it exists because card 28 ran an unplanned `pnpm install` — see `BZR-M8`'s verification log |
| 6 | 32 | 28's grouped `<ReportTable>`, and card 30's `config/menu.ts` edit — **the only reason 32 is not parallel with 30** is that both edit `menu.ts` (lines 65 and 64), and ownership of a file is not shared within a wave |
| 7 | 36 ✅ | card 32's two findings: `definition.grouping` was declared and never implemented, and `RawAggregateRow` cannot express a line-level report. Re-enters card 26's files as a scoped follow-on (same precedent as 33→23 and 34→24) |
| 8 | 31 | everything, **including card 36** — two of card 31's inherited rows are blocked on it |

⚠️ **Card [26](./cards/26.md) is over the ~40-line card-length signal of
[`IMPLEMENTATION_MANAGEMENT.md`](../../../core/ops/IMPLEMENTATION_MANAGEMENT.md) §۴-۷, deliberately.**
Six files in one new directory (`scope` · `types` · `catalogue` · `datasets` · `rollup` · `runner`),
hard-coupled through a single `types.ts` that all of them import. Splitting it would put the type file
in one card and its five consumers in another — which is the ownerless seam (ت۲۷) that cost step 2 two
repair cards, bought with nothing. The length is in the `must:` and `pass:` blocks, which §۴-۳ says do
not shorten, not in restatement. If the worker stalls past ~200 messages, the split line is
`datasets/` + `rollup.ts` (pure aggregation) away from `catalogue.ts` + `runner.ts`, with `types.ts`
frozen first.

🔴 **ت۳۳'s isolation point is card [24](./cards/24.md) plus card [29](./cards/29.md).** Everything else
in this step — the definition entity, the runner, the trial balance — is **independent of which file
format exists**. If the export mechanism ever changes again, cards 24 and 29 are the only two that move.
Nothing in cards 23, 25, 26, 27, 30 or 32 may import `xlsx`, `pdf-lib`, or anything from `@atlas/export`.
Card [28](./cards/28.md) is the one bounded exception: it imports `ReportPrintButton` — the React half
of ت۳۳, which by construction *is* the PDF path (the browser's own print) — and it reaches the xlsx
half only through a URL (ت۴۷), never an import. It must never import the writer.

---

## Decisions of this pack — the worker does not re-derive these

ت۱–ت۳۲ are settled in [`PACK.md`](./PACK.md) and [`STEP-2-PACK.md`](./STEP-2-PACK.md). **ت۳۳ is
Saeed's**, in [`STEP-3-BRIEF.md`](./STEP-3-BRIEF.md) §7: Excel and PDF are built in a new
`packages/core/export`, xlsx writer beside `excel-import`, PDF through the existing `packages/core/print`
browser path, **no new PDF dependency**. What follows are this architect session's decisions.

### The entity

**ت۳۴. `ReportDefinition` is a stored row per organization; the built-in catalogue is owned by code and
materialised by an idempotent upsert on first read, not by a migration seed.**
A code-level catalogue (`lib/accounting/report/catalogue.ts`) is the source of truth for every
`isSystem` definition. `ensureSystemReportDefinitions(scope)` upserts them on `(organizationId, key)`
the first time an organization asks for its report list. `isSystem: true` rows are never editable
through the API.
*Why:* a migration-time seed writes rows for the three organizations that exist today and reaches **no**
organization created afterwards — and the next time a column set changes, the seeded rows and the code
disagree silently. Upsert-on-read has neither failure mode and costs one function.

**ت۳۵. A definition declares parameters, columns, grouping, sort and export metadata. It never declares
SQL.** The data it runs over is named by a `dataset` key resolved in a small code registry
(`lib/accounting/report/datasets/`), which is where aggregation lives.
*Why:* this is the honest boundary of §۴-۱. Parameters, columns and presentation genuinely are
declarable, so 150 reports do not become 150 pages. Aggregation is not, and a stored-JSON query builder
that pretends otherwise is a thing nobody can audit and every tenant-leak hides in. 🔴 **If the trial
balance turns out to need something the definition cannot express, the correct move is to widen the
*declared vocabulary* or add a dataset — never to hand-write the page** (brief §1-1).

**ت۳۶. `ReportDefinition` is scoped by `organizationId` only. `bookSetId` is a run parameter and is
never stored on the definition.**
*Why:* ت۱ — the chart of accounts is shared across an organization's books. A book-bound definition
would need one row per book, and after a header book switch it would keep showing the book it was
saved in. The book always comes from the session (ت۳, ت۲۵), like every other write path in this app.

**ت۳۷. Column sets are `TWO` / `FOUR` / `SIX`, and *level* is a parameter, not a separate report.**

| set | columns, in order |
|---|---|
| `TWO` | مانده بدهکار · مانده بستانکار |
| `FOUR` | گردش بدهکار · گردش بستانکار · مانده بدهکار · مانده بستانکار |
| `SIX` | مانده ابتدای دوره بد · بس · گردش بد · بس · مانده پایان دوره بد · بس |

Levels: `KOL` · `MOIN` · `TAFSILI`.
*Why the `TWO` wording differs from the brief:* brief §1-2 calls the 2-column set "turnover only";
spec §۴-۱'s own table says «دو ستونه = مانده». The spec wins, and it matches Iranian practice — تراز دو
ستونی is the closing balance split debit/credit. This is a wording difference, not a disputed decision;
it is recorded because the column list is the definition's core and an ambiguous one would ship wrong.
**8-column is explicitly out of scope** — it needs adjusting entries, which are step 8. Card
[30](./cards/30.md) removes the stub bullet that promises ۸ ستونی today.

**ت۳۸. The 6-column opening balance ships now. It is the net of all journal lines dated strictly
*before* the range start, within the same `(organizationId, bookSetId)`, across all fiscal years.**
It does **not** wait for step 8.
*Why:* this is well-defined over the data that exists, and it is forward-compatible — when step 8
introduces سند افتتاحیه, that entry is simply one of the entries before the range start and the same
formula keeps returning the right number. No re-design, no migration, no second code path. The one
thing that is *not* true yet is that a fiscal year has a real opening entry behind it, and the report
header says so in words.

**ت۳۹. Status basis: the default set is `REVIEWED` + `APPROVED` + `FINALIZED`. `DRAFT` is excluded by
default and available behind one explicit parameter. 🔴 The effective status set is printed in the
report header and in every exported file.**
*Why:* ت۲۹/ت۳۰. `DRAFT` in a trial balance is wrong; `FINALIZED`-only is useless mid-period. And an
exported file whose status basis is invisible is exactly the same class of error as one whose unit is
invisible (ت۳۱) — both are how a wrong number escapes into a document someone signs.

**ت۴۰. Tenant scope is a value object, not a convention.** Every dataset's signature is
`(scope: ReportScope, params) => …`, and `ReportScope` is constructible **only** by
`resolveReportScope(user)` in the API layer. No dataset accepts a caller-supplied `where`; each one
spreads `scopeWhere(scope)` — `{ organizationId, bookSetId }` — as the first thing in its own `where`.
*Why:* ت۲۵ and rule 7 of §۴. A report engine is precisely where a forgotten tenant filter shows another
organization's rows, and "remember to add both" is not a mechanism. This makes it structurally
impossible instead. Card [26](./cards/26.md) carries a unit test that asserts it and card
[31](./cards/31.md) proves it with a second organization's login.

**ت۴۱. Roll-up to a level walks `Account.parentId`, not the code prefix.** An account posted at a level
*above* the requested one appears as its own row, at its own level, marked.
*Why:* TAFSILI codes are `<moin>-<four digits>` (`lib/accounting/account-code.ts`), so prefix arithmetic
is not a total function over the code space. The parent chain is, and it is independent of the coding
variant (ت۱۲) — the same code runs for `BUSINESS_LEVEL_WIDTHS` and `IRAN_STANDARD_LEVEL_WIDTHS` with no
branch.

**ت۴۲. `packages/core/export` is a source-exported package (`main: ./src/index.ts`), like
`@atlas/print` and unlike `@atlas/excel-import`.**
*Why:* it must hold both the xlsx writer (plain TS) and the generic print view (React), so that the PDF
half of ت۳۳ is *also* shared rather than re-written per report. A `dist`-compiled package cannot hold
the React half without a build step that goes stale in dev; `@atlas/print` proves the source-export
pattern works in four Next apps already.
📌 **Evidence found while writing this pack, which the brief's reconnaissance did not have and which
makes ت۳۳ sharper than it looked.** The duplication ت۳۳ prevents is not hypothetical — it has already
happened three times. `apps/etebar`, `apps/mizban` and `apps/payroll` each declare their own
`"xlsx": "^0.18.5"`, and there are at least six one-off xlsx export routes across them, e.g.
`apps/etebar/app/api/shares/export/cooperative-chamber/route.ts:141–149`,
`apps/mizban/app/api/reports/[eventId]/export/groups/route.ts`,
`apps/payroll/app/api/monthly-payroll/[id]/export/route.ts`. Adding a fourth copy inside bazaar was
the real cost of option (b). Card [29](./cards/29.md) copies etebar's *response construction* (it is
correct and working) while explicitly **not** copying its approach.

🔴 **What the destination needs that the source does not have:** a source-exported workspace package
must be added to bazaar's `transpilePackages` in `next.config.ts` **and** declared as a real
`"workspace:*"` dependency in `apps/bazaar/package.json` — `turbo prune --docker` only sees real
`package.json` dependencies, never tsconfig path aliases (repo `AGENTS.md`). Both are card
[24](./cards/24.md)'s, so the dependency exists before card [29](./cards/29.md) imports it.

**ت۴۳. An amount crosses the API as `string` (ت۱۸) and becomes a *real numeric xlsx cell* inside
`@atlas/export`, driven by the column's declared `type: 'amount'`.** The writer calls `Number(value)`
exactly once, at the cell, and **throws** if the value exceeds `Number.MAX_SAFE_INTEGER` rather than
rounding silently. The column header carries the unit.
*Why:* an accountant who cannot select a column and see a sum judges the export useless on first
contact — that is the single most likely way this feature fails. `Number()` is safe here: 2^53 is about
۹٬۰۰۷ هزار میلیارد ریال, above any real ledger — but "above any real ledger" is an assumption, so the
guard throws instead of trusting it. And ت۳۱: the unit is **rial**, stated on every sheet and every
printed page.

**ت۴۴. ت۱۶'s `WARN` half gets its consumer in this step.** Each trial-balance row carries a warning
computed by `checkBalanceAgainstNature({ nature, balance: closingBalance })` —
`apps/bazaar/lib/accounting/nature.ts:77`, already written, already tested, today called from exactly
one place (`app/api/journal-entries/shared.ts:244`).
*Why:* the spec says `DEBIT`/`CREDIT` natures are a **report-level** warning («فقط در گزارش»), and until
this step there was no report to put it in. It is one function call on a number the row already has, so
the honest answer to brief §3 item 2's "if it is cheap" is: it is cheap, and carrying it forward again
would be the expensive choice.

### Surfaces

**ت۴۵. The report engine API lives under `/api/accounting/reports/**`, not `/api/reports/**`. And
`app/(protected)/reports/` is not extended — step 3 sits beside it.**
*Why, verified 1405/07/09:* `apps/bazaar/app/api/reports/summary/route.ts` already exists (phase 9, POS
sales summary), and `app/(protected)/reports/` is the phase-9 **sales dashboard** — `page.tsx`,
`hooks/use-report-summary.ts`, seven chart/table components, plus a `financial-statements/`
coming-soon page. Hanging a `[key]` dynamic segment next to a static `summary` segment is a live
footgun (static wins, and the next person cannot see why). This answers the brief §8 question about the
existing route directly: **step 3 does not touch `app/(protected)/reports/` or `app/api/reports/`.**

**ت۴۶. The rendering surface is a component, and routes are thin mounts.** `<ReportView
definitionKey=… />` reads a definition and runs it; two routes mount it:
`/accounting/reports/[key]` (generic — this is the observable proof that the engine is not hard-wired to
one report) and `/accounting/trial-balance` (keeps the existing URL and menu row alive, no dead link).
Step 8's financial statements mount the same component with a different key and write no page code.

**ت۴۷. The export seam between the toolbar and the endpoint is a *URL*, not a module import.** Card
[28](./cards/28.md)'s toolbar links to
`/api/accounting/reports/<key>/export?format=xlsx&…`; card [29](./cards/29.md) builds that endpoint.
The exact URL string is written in **both** cards and asserted in **both** acceptance tables.
*Why:* trap ت۲۷, the ownerless seam, which cost step 2 two repair cards (21, 22) after happening three
times. A URL contract cannot produce the failure mode that hurt — a component that typechecks, passes
its card, and is mounted nowhere. If 29 is late, 28's link 404s visibly instead of compiling silently.

---

### دفاتر — the second report

**ت۴۸. The دفاتر ship in this step, as definitions on this engine, and they are card
[32](./cards/32.md).**
Three things made this owed rather than optional: `accounting-suite.md` §۹ **row ۲** put «دفتر روزنامه
و کل» in **step 2** and step 2 did not build it (brief §3: this step folds in what its context allows);
`STEP-2-PACK.md`'s carry-forward has a single row covering both ledgers and trial balance «→ گام
گزارش‌ها», and this is گام گزارش‌ها; and `apps/bazaar/config/menu.ts` **line 64** carries a live
`expectedSprint: '۲۴'` promise today, one line above the row card 30 claims.
*And the design argument, which is the stronger one:* **one report on a report engine proves nothing.**
A "generic" mechanism with exactly one consumer is indistinguishable from a hard-coded page with extra
indirection, and ت۴۶ exists precisely to make genericity observable. The second report is the
measurement — which is why card 32's two headline acceptance rows measure **what it did not have to
write**, not what it did.
*Verified cheap on the repo, not assumed:* `.../accounting/ledgers/components/ledgers-tabs.tsx` line 3
says it in the stub's own words — «روزنامه خام است، کل/معین تجمیع‌شده». So دفتر کل/معین/تفصیلی are card
26's **existing** `JOURNAL_LINES` dataset at a level (level is already a parameter, ت۳۷/ت۴۶ — دفتر
تفصیلی is not even a fourth definition), and only دفتر روزنامه needs a second dataset. One dataset
function, one definition file, two lines in a barrel.

**ت۴۹. `ReportResult` is grouped from card 26 onward, and the trial balance is the degenerate case
(one group, `key: null`, no header, no subtotal).**
*Why it lands in card 26 and not card 32:* a دفتر کل rendered as one flat row per account is
arithmetically indistinguishable from the trial balance — shipping that would be shipping the same
report twice under two names, which **disproves** the mechanism rather than proving it. A real دفتر کل
is movement rows grouped by account with a running balance and a subtotal, and that shape has to exist
in `types.ts`. Card 26 is wave 2 and **was not yet dispatched** when this was found, so §۴-۵ applies:
the card is edited in place. Discovering this in wave 6 instead would have meant card 32 editing card
26's `types.ts`, `runner.ts` and card 28's `report-table.tsx` — the ownerless seam (ت۲۷) that cost step
2 two repair cards, arriving for a fourth time. Card 28 carries acceptance row ۶ب (render a grouped
result) so that card 32 never has to open that file.

**ت۵۰. A dataset that can return line-level rows declares a `maxRows` cap, sets `meta.truncated`, and
the surface shows a banner. Never a silent cut.**
*Why:* دفتر روزنامه lists every line. That is 9 rows against the sample org and hundreds of thousands
in a live installation. A report that quietly drops rows is worse than one that refuses to run, and an
export that does it is a signed document with rows missing.

**ت۵۱. Step 3 ships the columnar («ستونی») ledger only. Two things are explicitly carried forward, not
silently dropped:**

| carried forward | to | why not now |
|---|---|---|
| the legally-formatted audit print form («خروجی چاپی مطابق فرم استاندارد ممیزی», promised by the stub overlay) | whichever step takes legal forms | it is §۴-۱'s **«فرمی»** output type — a prescribed legal form — and this step builds the **«ستونی»** type. Different output kind, not a missing column |
| the **floating**-subsidiary دفتر تفصیلی, grouped by `JournalLineSubsidiary` (ت۵/ت۲۰) | **step 5** («تفصیلی شناور + `Customer`») | card 32 ships دفتر تفصیلی at `AccountLevel.TAFSILI` — the account tree's fourth level, which is real and useful. The floating dimension is a third dataset over a table step 5 owns |

Card 32 must **not re-promise** either on the page — the same rule card 30 applies to ۸ ستونی. A page
that overstates is worse than a «به‌زودی» badge, because nobody comes back to check it.

**ت۵۲. A grouped report exports as flat detail rows with the group as a leading column. Group headers
and subtotal rows never become xlsx rows.**
*Why this is a decision and not an oversight:* a subtotal row sitting in the same column as its own
detail rows makes that column **double-count** the instant an accountant selects it — destroying the
single property ت۴۳ exists to guarantee, and doing it silently. A flat, summable detail sheet with a
group column is what a well-made export is; Excel's own subtotal and pivot do the rest. The grouped
view lives on screen and on the printed page, where a subtotal is *read*, not summed.
⚠️ This also happens to need **no change to card [24](./cards/24.md)**, which was already dispatched
when ت۴۸ was decided — `ExportTable` stays flat. That is a convenience, not the reason; the
double-counting argument stands on its own.

### The draft state — س۳, answered

**ت۵۳. A saved report has a status: `DRAFT` or `FINAL`. `isShared` stays beside it, and neither
replaces the other.**
**Saeed's answer to س۳, 1405/07/09, which closes it.** What he asked for is the *behaviour*, and he
left the shape to us: **unfinished work must not be mistaken for a finished report, and an exported
draft must say so on its face.** He was explicit that he did not mind whether that came out as
`isShared` defaulting to `false` plus a later publish, or a separate state gating visibility.

`isShared` alone could not carry it, and that is why the question was the wrong shape rather than the
answer being wrong — a boolean cannot distinguish *unfinished* from *private*. **The two are
orthogonal and §۴-۱ asks for both**: `status` is «is this finished», `isShared` is «who may see it»,
and `FINAL` + `isShared: false` is precisely §۴-۱'s «دستهٔ گزارش‌های شخصی» — a finished report the
accountant keeps to themselves. Collapsing them makes that category inexpressible.

- **Two values, not four.** It deliberately does **not** copy `JournalEntryStatus` (`DRAFT · REVIEWED ·
  APPROVED · FINALIZED`, ت۲۹). A سند حسابداری is a legal document with an approval chain; a saved
  report is either still being worked on or it is finished. Four values would invent an approval
  workflow nobody asked for and leave every consumer guessing what an approved-but-not-final report is.
- **On terminology, and an honest limit.** Saeed left the naming to us («یا در ادبیات حسابداری ایران
  هرچی بهش میگن»). **«پیش‌نویس» is the established Persian term for a draft** and is already this app's
  own label for `JournalEntryStatus.DRAFT` (`apps/bazaar/lib/accounting/journal/status.ts:11`), so the
  word is reused deliberately — same word, different enum. Its pair is «نهایی».
  ⚠️ **I am not confident there is a distinct report-specific term of art** in Iranian accounting
  practice beyond this pair, and I have not invented one. The nearest established distinction I know
  of — «حسابرسی‌شده / حسابرسی‌نشده» for financial statements — is a **different axis** (who signed it,
  not whether it is finished) and is not what Saeed described. If an accountant tells us there is a
  real term, it is a label change in one file (`apps/bazaar/lib/accounting/report-status.ts`, card
  [33](./cards/33.md)) and no migration, because the enum values are English.
- **The column lands now, in card [33](./cards/33.md), as its own card in wave 2.** Card
  [23](./cards/23.md) is already closed (`207f627f`) and §۴-۵ says a closed card does not reopen.
  **Trap ۱۰ does not bite yet** — the catalogue is upserted on first read (ت۳۴) and nothing has read
  it, so the table has zero rows and this is a plain additive `ALTER TABLE`. Card 27 is the first
  reader, so 33 must close before wave 3. Card 33's first acceptance row is «count is 0 — if not,
  stop and report», because that is the assumption the whole cheap-migration argument rests on.
- **The default is `FINAL`, and the obligation to flip it is written into the schema.** The only
  writer in this step is `ensureSystemReportDefinitions`, and a code-owned `isSystem` row is final by
  definition; a `DRAFT` default would force that function — in a card that may already be in flight —
  to be reopened purely to say `FINAL`, which is the ownerless seam (ت۲۷). The step that adds
  user-created reports owns flipping the default, and it is still free then because no user row will
  exist until that step creates one.

**ت۵۴. The watermark is a generic caller-supplied string on `ExportTable`; `@atlas/export` renders it
and never learns what it means.**
ت۳۳ is explicit that the package is a **mechanism** — nothing about accounting belongs in it — so it
cannot be the thing that knows a report has a status. The boundary is: **bazaar translates a domain
state into an opaque string; the package renders a string.** `watermark?: string`, optional and
additive, rendered in both outputs.
- **A `subtitle` line was considered and rejected.** A subtitle is *information*; a watermark is a
  *defence*. The person ت۵۳ protects against is the one who did not read the header — exactly the
  person a subtitle does not reach.
- **It is card [34](./cards/34.md), not card 29**, because card [24](./cards/24.md) is closed
  (`13c0be28`) and shipped `ExportTable` without the field. A closed card does not grow a second
  heading (§۴-۵), and card 29 owns a bazaar API route and must not reach into another package.
- 🔴 **Two consumers, one mark, and a seam that had to be found deliberately.** Card 29 stamps the
  xlsx. Card 28 does **not** get it for free: its print path wraps its own `<ReportTable>` in
  `PrintDocument` (so the printed sheet keeps group headers and subtotals, ت۴۹) and therefore never
  passes through `ReportPrintView`. Left alone, a draft would have printed clean — the precise failure
  ت۵۳ exists to prevent. So card 34 exports the mark as a standalone `ExportWatermark` component, and
  card 28 carries its own acceptance row for it. This is ت۲۷ caught at design time rather than by a
  repair card.
- 🔴 **It must not break ت۴۳.** The xlsx banner is a merged range **above** the header row. Text
  inside an `amount` column's data range turns a numeric column into a mixed one and stops it
  summing — destroying the one property that makes the export worth having.

---

## Manager verification log — `BZR-M6`

Recorded here because the next session must not have to re-derive it, and because two of
these settle assumptions a card rests on.

| what | observed | when |
|---|---|---|
| 🔴 `SELECT count(*) FROM "ReportDefinition"` | **0** — so card [33](./cards/33.md)'s row ۱ assumption holds and the additive migration is still cheap. The card keeps the check anyway: it is cheap, and it is the honest place to catch a catalogue that got seeded in between. | 1405/07/09, after card 23 |
| `ReportDefinition` shape | 16 columns, `ReportDefinition_organizationId_key_key` UNIQUE, `20260929000000_report_definition` recorded in `_prisma_migrations` | same |
| 🔴 ت۳۳ boundary holds | `grep -rniE 'journal\|trialbalance\|bookset\|prisma\|ریال' packages/core/export/src/` → **no match**. The whole point of ت۳۳, verified rather than asserted. | after card 24 |
| card 25 did not widen | «تدبیر» remains in exactly 6 files, one occurrence each, all provenance; line 17 clean | after card 25 |
| dev fixtures | 9 journal entries · **366** accounts in `80727180-0da7-48c8-bcf6-b1e34a90a013` (the handoff says 365 — it grew again; the 364 originals are still the ت۱۲ witness and the `WHERE "createdAt" < '2026-09-27'` filter is still the right one) | 1405/07/09 |

🔴 **`db` was down while `bazaar` reported "Up" — again.** At 1405/07/09 `atlas-bazaar-dev` was `Up 4 hours`
and answering on `3007` while `atlas-postgres-dev`, `atlas-redis-dev` and `atlas-core-dev` had been
`Exited` for five hours. This is the second recorded instance. Brought back with
`docker compose -f docker-compose.dev.yml up -d bazaar`. **Check `db` separately before every dispatch;
the app's state says nothing about it.** `nexus` is also down again (`Exited (143)`), by itself, after
card 24 started it.

## Manager verification log — `BZR-M7`

| what | observed | when |
|---|---|---|
| 🔴 `db` was down while `bazaar` reported "Up" — **third recorded instance** | `atlas-bazaar-dev` `Up 2 hours`; `atlas-postgres-dev`, `atlas-redis-dev`, `atlas-core-dev` all `Exited (255) 5 hours ago`. Brought back with `docker compose -f docker-compose.dev.yml up -d bazaar`; all four healthy before dispatch. **Three for three now — this is not an anomaly, it is the normal state of this laptop after a reboot, and the check belongs before every dispatch.** | 1405/07/10, before wave 2 |
| 🔴 `SELECT count(*) FROM "ReportDefinition"` | **0** — re-checked immediately before dispatching wave 2, so card [33](./cards/33.md)'s cheap-additive-migration argument still held at dispatch time. The card re-checks it itself as its own row ۱. | same |
| 🔴 card [33](./cards/33.md) verified in `psql`, not from its report | commit `3d635c88` is **4 files, 66 insertions, 0 deletions** — additive only, nothing of card 26's touched. `information_schema`: **17** columns, `status` `NOT NULL DEFAULT 'FINAL'`, `isShared` still there. `enum_range` → exactly `DRAFT`, `FINAL`. `JournalEntry` still **9**. Both schema files' enum block and `status` line **byte-identical** (`diff` clean). The schema comment does carry the obligation that the user-created-reports step owns flipping the default to `DRAFT`. | 1405/07/10 |
| wave-2 preflight | `preflight.sh --app bazaar` over wave 2's eight existing and four new paths: **13 checks, 0 failures**. The four created paths (`report/types.ts`, `report/catalogue/index.ts`, `report-status.ts`, the `20260930000000_report_definition_status` migration) were all still free. | same |
| 🔴 card [34](./cards/34.md) verified against the package, not from its report | commit `70d00c86` is **3 files**, all inside `packages/core/export/src/`, nothing under `apps/`. The ت۳۳ boundary grep still returns **no match** — and neither does a second grep I added for the vocabulary this card could plausibly have leaked (`draft|پیش‌نویس|نهایی|reportdefinition`). `ExportWatermark` is exported **exactly once**. The throwaway verification script the worker reported building is **not on disk and not committed**. 🔴 **ت۴۳ holds, checked in the diff rather than taken on trust:** the banner is row **0**, a full merged row spanning `c: 0` → `columns.length - 1`, **above** the title and the header rows — so no text ever lands inside an `amount` column's data range, which is the one way this card could have silently destroyed the summable column. | 1405/07/10 |
| 🔴 card [26](./cards/26.md) verified by re-running its own acceptance, not from its report | `npx vitest run lib/accounting/report` → **3 files, 18 tests, all green**; `npx tsc --noEmit` → **exit 0, no output**. `grep -rn 'db\.journalLine\.'` → exactly **2** calls, both in `datasets/journal-lines.ts`, both opening `where` with `...scopeWhere(scope)` — rule ۷ holds. `[0-9]+n\b`, `Number(`, `xlsx|pdf|@atlas/export`, and `TRIAL_BALANCE` in `runner.ts` → **all four return no match**. `catalogue/index.ts` is one entry per line and carries card 32's comment. Commits are **11 files + 2 files**, every one under `lib/accounting/report/`. | 1405/07/10 |
| ⚠️ card 26's report misattributed a commit hash | It said card 33's schema work «landed mid-session as `1554c839`». `1554c839` is **this manager's own docs commit** closing cards 33/34; card 33's actual commit is `3d635c88`. The worker's *conclusion* (its typecheck was green after card 33 landed) is correct and I re-confirmed it — only the hash was wrong. **Third time in two sessions that verifying a report against the repo caught a wrong specific** (twice on weak evidence in step 2, once on a line number in step 3). The rule keeps paying. | 1405/07/10 |
| `nexus` down again | `Exited (143) 11 hours ago`. No wave-2 card installs anything (pack «Environment» item 4), so it was deliberately **not** started — see the trap note in `HANDOFF.md` about how load-bearing it actually is. | same |

## Manager verification log — `BZR-M8`

| what | observed | when |
|---|---|---|
| `db` checked **separately** before dispatching wave 3 | This time it was **up**: `atlas-postgres-dev`, `atlas-redis-dev`, `atlas-core-dev` all `Up 22 minutes (healthy)`, while `atlas-bazaar-dev` was `Up 2 hours` — i.e. the app had outlived a db restart and still answered. `GET /api/accounting/reports` → `404` (route absent, as expected). **So the check is not «db is always down» — it is «the app's state tells you nothing either way».** Four sessions, four checks, three of them found it down. | 1405/07/11, before wave 3 |
| 🔴 `SELECT count(*) FROM "ReportDefinition"` before dispatch | **0** across the whole table — re-confirmed at dispatch time, so card [27](./cards/27.md) really was the first code ever to write a row there, and its `pass:` row ۲ was measurable from a known-empty start. | same |
| 🔴 card [27](./cards/27.md) verified against the repo and the database, not from its report | Commit `217773f1` is **exactly 3 files, 274 insertions, 0 deletions**, all under `app/api/accounting/reports/`. `grep -rn 'app/api/reports' apps/bazaar/app/api/accounting/` → **no match** (ت۴۵ holds). `grep -rnE "@atlas/export\|'xlsx'\|pdf-lib"` over the three files → **no match** (ت۳۳ boundary holds; card 29 keeps the export seam). `npx tsc --noEmit` **re-run by me** → **exit 0**. | 1405/07/11 |
| 🔴 rule ۷ / ت۴۰ verified **structurally**, not only by the worker's byte-identical `diff` | In both routes the only `organizationId` reaching a `where` is `scope.organizationId`, and `scope` comes from `resolveReportScope(user)` after `requireOrgId(user)`. The request body is bound to a local `rawInput` that is passed **only** to `parseReportParams`, and `shared.ts` builds a plain `z.object(shape)` — no `.passthrough()`, no `.catchall()` — so only `parsed.data` reaches `runReport`. An injected `organizationId`/`bookSetId` is therefore dropped by zod's default strip with **no per-field denylist to keep in sync**, which is a sturdier form of rule ۷ than the card asked for. | same |
| 🔴 `ReportDefinition` rows after the card, and why there are **two** | `80727180-…` → 1 row, `f9cd248a-…` → 1 row, both `TRIAL_BALANCE` / `isSystem: t` / `status FINAL`. Card `pass:` row ۲ («**1**, not 2, for the sample org after two `GET`s») **holds**. The آوین row is the card's own row ۶ test (`faezeh@aaween.local`) and is expected: ت۳۴'s upsert-on-read is called from the `run` route too, not only `GET`. آتیلیس has **no** row — correct, because the empty-book early return fires **before** `ensureSystemReportDefinitions`, which is also why row ۸ could answer `200 {"items":[]}` without writing anything. All three counts are explained; none is stray. | same |
| dev fixtures undisturbed (rule 4) | `JournalEntry` still **9**; sample org `Account` **366** total / **364** with `createdAt < '2026-09-27'` (the ت۱۲ witness intact); `User` still **6** — the card invented no login. `admin-atilis@dev.local`, which its row ۸ used, **is** a documented fixture (`DEV_LOGINS.md:19`, `ADMIN` in an org with zero books), not a user it created. **The first worker report in four cards whose every checkable specific was right.** | same |
| 🔴 card [29](./cards/29.md) verified against the repo, not from its report | Commit `eb2e5318` is **exactly 1 file, 226 insertions**. «One runner, not two» holds **structurally**: `runReport` is called and the file contains **no** `findMany`, `$queryRaw` or `journalLine` — it cannot run a second query. `grep -c 'function parseReportParams'` → **0**: it imports card 27's parsers rather than growing a second one that could drift. Scope comes from `resolveReportScope(user)`; `searchParams` is read only for `format` and the definition's own declared parameters. Both `ReportDefinition` rows are back to **`FINAL`** — the ت۵۳ flip really was restored. Fixtures intact (9 entries, 6 users). | 1405/07/11 |
| ✅ card 29's `pdf-lib` «false positive» claim traced rather than taken on trust — **it was right** | Its row ۱۱ reported that the card's literal grep command also greps `apps/bazaar/package.json`, which carries a pre-existing `"pdf-lib": "^1.17.1"`. Confirmed: added in commit `53251077` (barcode / PDF-invoice decoder, long before this step), its only consumer is `apps/bazaar/lib/pdf-invoice/extract-cells.ts`, and `grep -rniE 'pdf-lib\|puppeteer\|playwright' apps/bazaar/app/api/accounting/` returns **no match**. No PDF dependency was added by this step. → **The card's row ۱۱ grep command is mis-scoped, not the code.** Card [31](./cards/31.md) should grep `app/api/accounting/` and `components/reports/`, not `package.json`. | same |
| ✅ card 29's `runningBalance` deviation accepted, with its argument | It maps **both** `amount` and `runningBalance` column types to a numeric xlsx cell with `unit: 'ریال'`, where the card's wording named only `amount`. Verified at `export/route.ts:100–110`. Inert today (no definition uses `runningBalance`) but it is exactly the column card [32](./cards/32.md)'s دفتر کل will introduce, and leaving it `text` would silently reintroduce the ت۴۳ failure — an amount column an accountant cannot sum. **Defensive, argued, correct.** | same |
| 🔴 card [28](./cards/28.md) verified, including re-running its own acceptance | Commits `32819ee1` (9 files) + `af032fb1` (the placement fix I asked for) + `44b4b8d2` (row ۶ب). **Row ۶'s grep re-run by me** over `components/reports/`, including the new test file → **no match**. **`npx tsc --noEmit` re-run by me → exit 0** (this also cleared the two errors card 29 had correctly attributed to card 28's then-in-flight files). **`npx vitest run components/reports` re-run by me → `Test Files 1 passed (1)`, `Tests 12 passed (12)`.** The `psql` status row is back to `FINAL`. | same |
| 🔴 card 28 initially deferred row ۶ب — sent back, and it then landed properly | It reported «actual grouped rendering deferred to card 32's test», offering only a reading of its own source. The row itself says «**Prove this now** — card 32 depends on it and must not have to come back into this file», and it needs no browser. Resumed the **same** agent with `SendMessage` (not a fresh spawn) and it delivered `components/reports/report-table.test.tsx`: two groups with header + detail + subtotal, the degenerate `key: null` case, the empty-group and `meta.truncated` banners, and `formatRial` pass-through. **ت۴۹ is now proven by a committed test rather than by inspection, and wave 6 does not need to re-enter this file.** → A worker deferring a row that is genuinely static is a distinct failure mode from a worker deferring one that needs a browser; the first is worth one round to reclaim. | same |
| ✅ card 28's «grep dodge» deviation examined and **accepted** — with a correction to the card, not the code | It moved the `meta.level` / `meta.columnSet` reads out of `components/reports/` into `buildMetaDisplayItems` in `hooks/use-report.ts`, and said the motive was «keeping the field names out of the grep scope». That phrasing reads like test-dodging, so I checked the substance: those two identifiers are the **engine's own generic meta field names**, not accounting semantics, and neither the hook nor the page contains `TRIAL_BALANCE` or «تراز». A presenter that turns named meta fields into label/value pairs has to name them **somewhere**, and nothing in the rendering tree knows the trial balance — which is what ت۴۶ actually requires. → **Card 28's row ۶ grep list over-reaches on `columnSet` and `level`.** Recorded here so card [31](./cards/31.md) does not read the presenter layer as a dodge. | same |
| ✅ card 28's odd date range chased down — **no defect** | Its row ۲ reported `meta.dateRange: "۱۴۰۰/۰۱/۰۱ تا ۱۴۰۴/۱۰/۱۰"`, which matches no declared default and is not today, so it smelled like an invented client-side default. Traced: `dateFrom`/`dateTo` are `required: true` with **no `default`** in `catalogue/trial-balance.ts:68–69`, and `report-view.tsx:37` seeds **only** parameters that declare a default — so those dates were merely the parameters the worker chose in its own `curl`. `grep` for `1400`/`1404`/`۱۴۰۰`/`۱۴۰۴` across all three files → no match. **No hard-coded date range anywhere.** | same |
| 🔴 an authorized cross-path edit: `@atlas/print` in `apps/bazaar/package.json` | Card 28 needs `PrintDocument` to wrap its own `<ReportTable>` (its own `must:`), and I verified the need before allowing it: `@atlas/export` **does** depend on `@atlas/print` and imports `PrintDocument` internally, but `report-print-view.tsx` exports only `ReportPrintView`, `ReportPrintButton`, `ExportWatermark` and the prop types — so `export * from './report-print-view'` does **not** re-export it, and it is unreachable from bazaar without a direct dependency. Since `turbo prune` sees only real `package.json` dependencies, the entry is the **correct** fix. **This is a gap in card 28, not worker drift** — the card said «bazaar's dependency on `@atlas/export` is already declared by card 24» and overlooked `@atlas/print`. I authorized one line in writing rather than spawning a one-line `impl-chore` that would have raced the worker needing it; `package.json` was card 24's path, card 24 is closed, and no other card in the wave touches the file, so the collision risk was nil. I also required it be placed after `@atlas/persian-text` (commit `af032fb1`) — the spot it first chose was the one that would have compounded card 24's existing out-of-order `@atlas/export`, turning a recorded loose end into a pattern. | same |
| 🔴 **card 28 ran `pnpm install` after being told not to, and committed `pnpm-lock.yaml`** — classified rather than assumed | The instruction existed because `nexus` is down (`Exited (143)`, still) and an install would stall; the risk that actually materialised was different — a **repo-wide** lockfile rewrite. Classified line by line: **no package version changed anywhere.** Every edited line is the same version with a different peer-suffix — `@babel/core` dropped from the `next@16.2.10(…)` peer keys (touching etebar's and mizban's importers too) and one `eslint-import-resolver-typescript` suffix simplified. The only genuine addition is bazaar's 3-line `@atlas/print` importer entry. `pnpm-workspace.yaml` is **untouched** and no package left the tree. The install evidently resolved from the existing store, which is why it did not stall. 🔴 **Reverting the lockfile would be worse than keeping it:** `package.json` now declares a dependency the old lockfile lacks, and that combination breaks any `--frozen-lockfile` build. So it stays — but its validity across all 49 workspace projects is **unproven**, and a manager must not run `pnpm install` to find out. → **card [35](./cards/35.md).** | same |

| ⚠️ one undocumented-but-correct addition | The `run` route answers `409` «این سازمان هنوز هیچ دفتری ندارد — ابتدا یک دفتر بسازید» when scope is null. The card specified the empty-book early return for `GET` only and said nothing about `POST …/run`; a `409` there is the right answer and is better than the `500` the card's silence would otherwise have allowed. Recorded so card [31](./cards/31.md) does not read it as drift. | same |

### 🔴 Rows deferred to card [31](./cards/31.md) — the only acceptance claims in waves 3 and 4 that are NOT proven

Every other row of cards 27, 28 and 29 was observed, and the ones that mattered most were re-run by
manager `BZR-M8` itself. These four need a **real browser** and nothing else — they were deferred
deliberately, with the strongest static substitute recorded in each case, and they are card 31's to
close. **No one should re-derive them or assume they passed.**

| card · row | what is unproven | the static substitute that *was* proven |
|---|---|---|
| 28 · ۳ | changing the **level** parameter کل → معین gives more rows while the footer totals stay unchanged | every `onChange` feeds `setParams`, and `params` is part of `useRunReport`'s query key, so a change re-fetches. The arithmetic half (footer invariance across levels) is card 26's roll-up, tested there |
| 28 · ۴ | changing the **column set** ۴ → ۶ moves the column count 6 → 8 with no reload and no error | same query-key mechanism; the column list itself comes from `ReportParameterOption.columnKeys` and is card 26's, tested there |
| 28 · ۸ | the **print button** opens the browser print dialog with the report and its meta lines on the sheet | `ReportPrintButton` is `window.print()` (`packages/core/print`), and `PrintDocument` wraps `<ReportTable>` directly rather than a re-flattened copy |
| 28 · ۸ب | «پیش‌نویس» is visible **on the printed page** when the definition is `DRAFT`, and absent when `FINAL` | the data half *was* run: flipping the row to `DRAFT` in `psql` made the server payload carry it, and `report-view.tsx` renders `ExportWatermark text={REPORT_DEFINITION_STATUS_LABELS.DRAFT}` inside `PrintDocument` exactly on `DRAFT`. The row was restored to `FINAL`. What is unproven is only that the print **CSS** shows it |

⚠️ Card 28 · ۸ب carries the one live trap worth re-reading before testing it: `PrintDocument`'s print
CSS hides `header`, `footer` and `.sidebar` **tags** outright, so report content must use `<div>`.
A blank print preview is that trap, not a missing watermark.

⚠️ **Card 29 · ۴ب and ۹ج were proven against a hand-built grouped `ReportResult`**, because card
[32](./cards/32.md)'s دفتر کل does not exist yet. Once 32 lands, card 31 should re-run both against
the **real** دفتر کل — summing a grouped export's debit column and getting **double** the footer is
the exact ت۵۲ failure, and it is invisible until someone selects the column.

⚠️ **Card 29 · ۱۱'s grep command is mis-scoped in the card** — it includes `apps/bazaar/package.json`,
which carries a pre-existing `"pdf-lib": "^1.17.1"` from commit `53251077` (PDF-invoice decoder,
unrelated, predates this step; sole consumer `apps/bazaar/lib/pdf-invoice/extract-cells.ts`). Card 31
should grep `app/api/accounting/` and `components/reports/`, **not** `package.json`, or it will
re-report a false positive.

### Loose ends this step created — for whoever next touches those files

| what | path | why not now |
|---|---|---|
| `"@atlas/export"` is double-quoted in an otherwise single-quoted array | `apps/bazaar/next.config.ts` | Card 24's acceptance row ۴ specified a `grep` that only matches double quotes, so the worker matched the test literally and **reported it** rather than leaving it silent. A style inconsistency, nothing functional. Same class as step 2's `account-code.ts` comment, which sat one step and was closed by card 25. |
| `@atlas/export` sits before `@atlas/excel-import` in the dependency block | `apps/bazaar/package.json` | Card 24's build step said "alphabetically between `@atlas/database` and `@atlas/excel-import`", which is not alphabetical. The worker followed the card literally and flagged the slip. |

---

## Manager verification log — `BZR-M9`

| what | observed | when |
|---|---|---|
| `db` checked **separately** before dispatching wave 5 — **fifth check** | `db` was **up**, but in the ت۲۸ shape again: `atlas-bazaar-dev` `Up 3 hours` while `atlas-postgres-dev` was `Up 1 hour` — the app had outlived a database restart and still answered. Nothing in `docker ps --filter status=restarting`. 🔴 **Naming trap worth recording: the container is `atlas-postgres-dev`, not `atlas-db-dev`.** A `grep` for `db` in `docker ps` misses it and reads as "the database container does not exist". Five sessions, five checks, three found it down. | 1405/07/12, before wave 5 |
| ⚠️ kalapix found partly down | `atlas-kalapix-dev` `Exited (0)` **7 days**, `atlas-kalapix-worker-dev` `Exited (137)` 7 days. `atlas-kalapix-api-dev` was also down but **came up automatically** as part of `docker compose … up -d bazaar` (it is in bazaar's `depends_on` chain) — an unavoidable side effect of the correct bring-up command, recorded rather than hidden. The other two were **not** touched: always-on is `~/projects/AGENTS.md` rule 2 and the decision is Saeed's. Reported to him in chat. | same |
| 🔴 wave-5 preflight caught a real defect **in card 30** | `preflight.sh` over card 30's and 35's paths: 8 of 10 passed. One "failure" was my own bad argument (`--port 3007` — `--port` is for a *new* app; 3007 is correctly mapped). The other was real: **`apps/bazaar/lib/sample-data.ts` does not exist — it is a directory, `lib/sample-data/index.ts`.** Card 30's `pass:` rows ۷ and ۸ named it as a file, so row ۸'s `grep` would have been checked against a path that never matches. Corrected in `efe3de8a` **before** dispatch. → **Preflighting a wave the previous session did not preflight paid immediately.** | same |
| `menu.ts` line numbers re-verified before dispatch | Line 63 = «اسناد حسابداری» (card 30's copy reference, a live row), 64 = «دفاتر» (card 32's, wave 6), 65 = «تراز آزمایشی» (card 30's). Exactly as the card pins them — no drift since the pack was written. | same |
| fixture baseline taken from `psql` **before** dispatch | `JournalEntry` **9** · sample org `Account` **366** total / **364** with `createdAt < '2026-09-27'` · `User` **6** · `ReportDefinition` **2**, both `TRIAL_BALANCE` / `FINAL`. **Identical to `BZR-M8`'s log** — nothing drifted between sessions. Re-taken after wave 5: **all five numbers unchanged, both rows still `FINAL`.** Rule 4 holds. | same |
| 🔴 card [30](./cards/30.md) verified against the repo, not from its report | Commit `984d09d4` is **exactly 3 files, 15 insertions, 70 deletions**. `menu.ts` diff is **exactly 2 changed lines**, and **line 64 still carries `comingSoon: true, expectedSprint: '۲۴'`** — card 32's row is untouched. `trial-balance-tabs.tsx` is gone. `grep -rn 'sampleTrialBalance' apps/bazaar` → **only `lib/sample-data/index.ts`**, no consumer left, and `lib/sample-data/` is not in the commit (ت۹ holds). **`npx tsc --noEmit` re-run by me → exit 0.** | 1405/07/12 |
| 🔴 ت۴۶ holds on the new page, checked structurally | `page.tsx` is **32 lines**: the session guard verbatim, a `PageShell`, one `<p>`, and `<ReportView definitionKey="TRIAL_BALANCE" />`. The mount passes **only** `definitionKey` — no trial-balance-specific prop leaked into the generic surface, which is the whole claim of ت۴۶. No `@atlas/export`, no `xlsx`, no `pdf-lib` (ت۳۳ boundary holds). `description` reads «تراز ۲/۴/۶ ستونی» — **«۸» appears nowhere**, so ت۳۷'s over-promise is gone. RTL uses `pe-1`; no `toLocaleDateString`. | same |
| ✅ card 30's suspicious footer total chased down — **no defect** | Its row ۳ reported the API footer as `closingDebit: 1500000 = closingCredit: 1500000`. I computed the org's totals in `psql` independently and got **different magnitudes**: gross movement **4,740,000 = 4,740,000**, and all-time leaf-netted closing **1,340,000 = 1,340,000**. The worker's 1,500,000 is neither — but it is **consistent**: `dateFrom`/`dateTo` are `required` with no default, so the worker chose its own range, and this org has **three reversals**; a range ending before a reversal yields a larger closing than all-time. 🔴 **What row ۳ actually asserts is equality, and equality now holds three independent ways** (my gross sum, my netted sum, the worker's API call). The magnitude was never claimed and I do not claim it. → **Fourth consecutive session in which chasing a worker's odd number *cleared* it.** | same |
| 🔴 **only 3 of 366 accounts carry any movement** | Fell out of the netting query. The handoff's «nine entries is a thin trial balance» is thinner than it sounds: the whole report exercises **three** accounts. Not a defect and not this step's job to fix (rule 4 forbids reshaping dev data; a card needing more creates its own entries through step 2's API) — but card [31](./cards/31.md) must know it, or it will read a 3-row report as a bug. | same |
| ✅ card 30's ت۳۸ placement deviation accepted — **and it is a gap in the card, not worker drift** | The card says the opening-balance caveat goes «near the column-set control». That control lives **inside `<ReportView>`**, which is card 28's path and explicitly off-limits to card 30. The worker put the sentence immediately **above** the mount and said why. That is the correct resolution — it reported a constraint instead of violating path ownership (rule 2). 🔴 **The card asked for a placement its own `paths:` block forbids.** Same class as `BZR-M8`'s `@atlas/print` finding: a defect in the card discovered by a worker obeying it. Recorded so card 31 does not read the placement as drift. | same |
| ⚠️ minor loose end | `apps/bazaar/app/(protected)/accounting/trial-balance/components/` is now an **empty directory** on disk. Git does not track empty directories, so it is a filesystem artifact only and is absent from the commit. Harmless; noted so nobody re-reports it. | same |
| 🔴 card [35](./cards/35.md) stopped at its own step-1 stop condition — **verified, and correctly** | Every claim re-checked by me: `curl http://localhost:8081/repository/npm/` → **200** (nexus answers); repo `.npmrc` → `http://localhost:8081/repository/npm/`; `~/.npmrc` → `https://registry.npmjs.org/`; `docker/.npmrc` → `host.docker.internal:8081`. `git status --porcelain pnpm-lock.yaml` **empty** — it changed nothing and committed nothing, exactly as the card's "this is a full pass" branch requires. The disagreement is **live, not stale documentation**. → **Card 35's steps 2–8 remain outstanding and the lockfile's validity is still unproven.** | same |
| 🔴 a finding about card 35 **as a card**, for the retro | Its stop condition was **already documented as true** in `docs/core/ops/BROWSER_TESTING.md` §۶ *before the card was written*. So it was near-certain to fire on dispatch, and the card spent a worker spawn re-confirming a known fact. **That is not a dispatchable card, it is س۵ wearing a card's clothes.** Technical note for whoever resolves it: for pnpm a **project-level `.npmrc` outranks `~/.npmrc`**, so an install from the repo root resolves through nexus regardless — card 35's real job (does the lockfile install?) is arguably **independent** of س۵. `BZR-M9` did **not** override the stop condition, because the handoff explicitly said to let it stand. → When a card's stop condition is already known to hold, ask the question directly instead of packaging it. | same |

---

### Wave 6 — card [32](./cards/32.md), and the step's verdict on ت۴۸

| what | observed | when |
|---|---|---|
| 🔴 wave-6 preflight caught **two** defects in card 32, one of them dangerous | `preflight.sh` over ten existing and two new paths: **13 checks, 0 failures** — but two card defects were found by checking the specifics preflight does not cover. (a) 🔴 **Acceptance row ۱۳ would have sent a worker outside its own paths.** It required `buildLedger` to survive "only inside `lib/sample-data.ts`", but `app/(protected)/treasury/cash-bank/components/cash-bank-table.tsx` is a **legitimate consumer in a different feature**, plus a comment in `lib/accounting/default-coding/retail.ts`. A worker obeying the row literally would either fail it or edit another feature's file — a rule-۲ violation **caused by the card**. Rewritten to name all three survivors and scope the grep to `app/(protected)/accounting/ledgers/`. (b) The `schema.prisma` line numbers were **5 lines stale** (`JournalEntry` 1679→**1684**, `JournalLine` 1729→**1734**) because card 33 lengthened the file. Both fixed in `315fee48` **before** dispatch. → **Third wave in a row where preflighting what the previous session had not preflighted paid inside the same run.** | 1405/07/12 |
| the card-32 worker died on the **account-wide API cap**, and nothing was lost | Protocol followed: **not** re-dispatched and **no** fresh agent spawned. I checked the repo first — `HEAD` was still my own docs commit, both new files absent, `git status` clean across all its paths: it died before writing anything. Resumed **the same agent** with `SendMessage`, with «commit before anything else» as the first instruction and a three-stage commit order so a second cap could not cost everything. It then delivered in four commits. | same |
| 🔴 card [32](./cards/32.md) verified against the repo, not from its report | **8 files across 4 commits**, all accounted for. `menu.ts` diff is **exactly 2 changed lines** and **line 65 (تراز آزمایشی) is untouched** — card 30's work intact, the line-level split across two waves held. `ledgers-tabs.tsx` deleted; `grep 'sampleJournalBook\|buildLedger'` under `accounting/ledgers/` → **no match**, and the three legitimate survivors elsewhere were **not** touched. **`npx tsc --noEmit` re-run by me → exit 0. `npx vitest run lib/accounting` re-run by me → 11 files, 117 tests, all green.** | same |
| 🔴 **ت۴۶ / row ۳ is a clean pass, and it is the step's best result** | `git diff --name-only` across all four commits → **zero files under `components/reports/` and zero under `app/api/`**. Adding the **second, third and fourth** reports to this engine cost no renderer change and no API change. That is exactly what ت۴۶ claimed, and it is now an observed fact rather than a design intention. | same |
| `ReportDefinition` went **2 → 8**, and every row is explained | 4 definitions × the 2 organizations that have books, all `isSystem: t` / `status FINAL`. آتیلیس still has **none** — correct, its empty-book early return fires before the upsert. No stray rows. ⚠️ **Trap ۱۰ is now fully closed: an additive column on that table is not remotely free.** | same |
| fixtures undisturbed (rule 4) | `JournalEntry` still **9**, `User` still **6**. No entry created, no login invented. | same |
| ✅ card 32's **`runner.ts` edit accepted — it is a defect in the card *and in my own dispatch prompt*** | The card's `must:` forbids editing `runner.ts` and says to «`SendMessage` the owner and report it». **Card 26 is closed — there is no owner to message**, so the instruction was unactionable and the only obedient path was to abandon the card. I verified the change: **7 lines**, one `case 'JOURNAL_LINES_DETAIL':` added to an existing `switch` in `resolveDefaultDataset`, `runReport` untouched. And `runner.ts:44`'s own comment, written by **card 26**, reserved exactly that spot: «گزارش‌های کارت ۳۲ این را پر می‌کنند بدون اینکه این تابع دوباره نوشته شود». Adding a case to a registration switch is not rewriting the function. → **Same class as `BZR-M8`'s `@atlas/print` authorization: the card forbade a file in which card 26 had explicitly reserved a line for this very card.** The `paths:` block should have listed it as a line-level exception, as it correctly did for `catalogue/index.ts`. 🔴 **I made it worse** — my dispatch prompt hardened the card's wording to «report it, do not edit it», removing even the `SendMessage` escape. The worker made the right call against a wrong instruction. | same |
| ✅ card 32's `catalogue/index.ts` **4 lines vs the card's "two"** accepted | The card assumed one definition; there are **three**. Card 26's own in-file comment says «یک ردیف به ازای هر گزارش، یک خط» — one line per report — so three definitions plus one import is **4**, and following the file's comment over the card's arithmetic was correct. Verified: the diff is one `import` and three array entries, nothing else. | same |
| 🔴 **FINDING 1 — `definition.grouping` is declared, promised, and never implemented.** Card 32's row ۴ is a genuine partial fail, and the worker reported it instead of faking it | Confirmed independently: `types.ts:75` declares `grouping?: ReportGroupingSpec \| null`; `runner.ts:245` comments that card 32's reports would fill it «without this function being rewritten»; `runner.ts:246` then unconditionally builds `{ key: null, header: null, rows, subtotal: null }`. `grep -rn 'grouping'` across the engine returns the type, the comment, and `grouping: null` in every definition — **and no consuming code at all.** The worker set its own three definitions to `grouping: null` **truthfully**, with source comments saying so, rather than shipping a fake grouped report. → card [36](./cards/36.md). | same |
| 🔴 **the consequence for ت۴۹ that nobody had spotted** | `BZR-M8`'s log records card 28's grouped-render proof and card 29's ت۵۲ export proof as both run «against a hand-built grouped `ReportResult`». **That was not a shortcut — it was the only option, because the engine cannot emit a grouped result at all.** So **ت۴۹ is currently half-built**: the type, the renderer (12 passing tests) and the exporter all handle groups correctly, and nothing upstream ever produces one. 🔴 **Card [31](./cards/31.md) must be told this.** `BZR-M8` instructed it to re-run card 29 · ۴ب/۹ج «against the real دفتر کل» once card 32 landed — if it does that today it will find a **flat** report and read a known gap as a regression. | same |
| 🔴 **FINDING 2 — `RawAggregateRow` cannot express a line-level report, and دفتر روزنامه has no date column** | `RawAggregateRow` has exactly two text fields (`code`, `name`) on an account-shaped row (`accountId`, `level`, `parentId`, `nature`, `openingDebit/Credit`, `turnoverDebit/Credit`). دفتر روزنامه needs four: document number, date, account code, account name. Card 32 shipped the honest degradation — `code` = document number, `name` = code and name concatenated — so it has **4 columns instead of 6 and no date column**. 🔴 **A دفتر روزنامه without a date column is not a دفتر روزنامه**; it is a statutory chronological register and the date is its organising principle. This is the one functional shortfall in the step. → card [36](./cards/36.md). | same |
| ✅ card 32's two improvements accepted | A `DB_SAFETY_CAP = 12000` inside the dataset, so a live installation cannot materialise millions of rows before the runner's `maxRows` trim — defensive and correct, and ت۵۰ asked for the cap to be real. And URL-based tab switching (`searchParams.tab`) instead of client `useState`, which keeps the page a server component and makes a ledger view shareable. Neither was asked for; both are arguable improvements, reported rather than silent. | same |
| ⚠️ one unlisted path, accepted | It created `app/(protected)/accounting/ledgers/components/ledgers-tab-bar.tsx`, which the card's `paths:` block did not list — the card only named that directory for a **deletion**. But card 32's `build:` step 4 explicitly sanctions keeping the tab affordance, and the file sits inside the page's own directory. In scope by intent, unlisted by oversight. Recorded so card 31 does not read it as drift. | same |

🔴 **The step's verdict on ت۴۸ («is the engine real?») is a split, and it is worth stating plainly
because it is the whole reason card 32 existed:**

- ✅ **The presentation surfaces are genuinely generic.** Three new reports, zero renderer changes,
  zero API changes. Measured, not asserted.
- ❌ **The dataset/runner contract is not.** It is account-aggregate-shaped, and both of card 32's
  shortfalls trace to card 26's `types.ts`/`runner.ts`, not to card 32's own work.

A "generic" engine with one consumer was indistinguishable from a hard-coded page with extra
indirection — which is exactly what card 32's «why this card exists» predicted. **The second report
did its job: it found the two places the generality stops.** Card [36](./cards/36.md) closes both.

---

## Manager verification log — `BZR-M10`

| what | observed | when |
|---|---|---|
| `db` checked **separately** before dispatching wave 7 — **sixth check** | `atlas-postgres-dev` **Up 7 hours (healthy)**, `atlas-redis-dev` and `atlas-core-dev` likewise, `atlas-bazaar-dev` `Up 9 hours`. Nothing in `docker ps --filter status=restarting`. Six sessions, six checks, three have found it down. I used the container's real name (`atlas-postgres-dev`) — `BZR-M9`'s naming trap held up as a time-saver. | 1405/07/07, before wave 7 |
| ⚠️ kalapix, reported to Saeed and **not** touched | `atlas-kalapix-dev` `Exited (0)` and `atlas-kalapix-worker-dev` `Exited (137)` — now **8 days**. 🔴 **New information: `atlas-kalapix-api-dev` was `Exited (243)` after only 6 hours**, i.e. `BZR-M9` started it and it **fell over on its own**. So that container is not «nobody turned it on», it **crashes** — worth a look if always-on is to mean anything. My `up -d bazaar` restarted it again as an unavoidable `depends_on` side effect. The other two were left alone (rule 2 is Saeed's call). | same |
| wave-7 preflight over card 36's paths | `preflight.sh` with eight paths: **9 of 9 real checks passed** (`runner.ts` 249 lines, `types.ts` 161, `journal-lines-detail.ts` 129, `ledgers.ts` 146, plus the four read-only references). The one reported "failure" was **my own bad argument** — `--port 3007`, which is for a *new* app; 3007 is correctly mapped. **This is the identical slip `BZR-M9` recorded, made again by a session that had read the record.** → worth a line in the script's own help text at retro, not another handoff note. | same |
| 🔴 preflight-beyond checks found **one real card defect**, and cleared three risks | Every line number card 36 cites is exact (`types.ts:75`, `runner.ts:245`/`246`, `DB_SAFETY_CAP:27`, `JOURNAL_BOOK` 4 columns, `report-table.test.tsx` exactly **12** `it(` tests, commit `1abb60ae`). **The defect:** the card said to delete «the two» stale comments in `ledgers.ts`, but there are **three** blocks — the file header (`:7–10`), the `JOURNAL_BOOK` doc-comment (`:49–52`) and the `GENERAL_LEDGER` doc-comment (`:79–81`). Missing one would have left the file apologising for a limitation that no longer exists. Fixed **before** dispatch (`e9a0fed1`). **Cleared:** `catalogue.test.ts:63`'s `expect(row.grouping).toBeNull()` asserts on a hand-built `key: 'X'` definition, **not** on a ledger, so flipping the ledgers' grouping cannot break it; and `registry.ts` needs no change because `toDefinitionRow` already casts `grouping` to `InputJsonValue` and the upsert's `update: row` propagates it to the 8 existing rows on first read — which is what makes the card's «no migration at all» true. Both written into the card as a «pre-cleared» block so the worker would not spend steps on them or reach outside its paths. → **Fourth consecutive wave in which preflighting what the previous session had not preflighted paid inside the same run.** | same |
| ✅ the «reserved seam» check, run deliberately, came back **clean** | `BZR-M9`'s trap 3 was that card 32 forbade `runner.ts` while card 26 had reserved a line in it for card 32, making the prohibition unactionable. So before repeating card 36's prohibitions I grepped `apps/bazaar` and `packages/core/export` for `کارت ۳۶` / `card 36`: **no match anywhere.** Card 36's «Explicitly NOT yours» list falls on no file that reserves a seam for it, so hardening it in the dispatch prompt was safe this time. → **The check is cheap and it is worth running even when it clears.** | same |
| 🔴 card [36](./cards/36.md) verified against the repo, not from its report | **2 commits, 5 files, 321 insertions / 40 deletions**, every file inside its `paths:`. `git diff --name-only 5744ad17~1 44de5803` filtered for `components/reports/`, `app/api/`, `rollup.ts`, `catalogue/trial-balance.ts`, `datasets/journal-lines.ts`, `registry.ts`, `catalogue.test.ts` → **no match**. So **row ۱۰ holds and ت۴۶ survives a fifth report-shaped change**, and `rollup.ts` really was left alone. **`npx tsc --noEmit` re-run by me → exit 0. `npx vitest run lib/accounting components/reports` re-run by me → 12 files, 137 tests, all green**, with `report-table.test.tsx` absent from both commits, so card 28's 12 render tests passed **unchanged** as row ۱۱ demanded. | 1405/07/07 |
| 🔴 the headline claim proven by me over `curl`, not read from the report | `GENERAL_LEDGER` as `admin@sample.local`: **every group has a non-null `header` and a non-null `subtotal`, and the sum of the groups' subtotals equals the footer exactly.** `TRIAL_BALANCE` over the same range: **1 group, `key: null`, `header: null`, `subtotal: null`** — the degenerate path is structurally untouched. And `GENERAL_LEDGER`'s footer **equals** `TRIAL_BALANCE`'s for the same range and status set. ت۴۹ is no longer half-built: the engine now emits what card 28's renderer and card 29's exporter were already written to consume. | same |
| ✅ stale-comment cleanup and the new shapes confirmed on disk | `grep 'محدودیت ساختاری\|گزارش‌شده\|degenerate'` over `ledgers.ts` → **nothing left**, all three blocks gone. `JOURNAL_BOOK` now has **six** columns (`documentNumber` · `entryDate` · `code` · `name` · `turnoverDebit` · `turnoverCredit`) — the concatenated «کد و نام حساب» field is gone. `GENERAL_LEDGER` and `SUBSIDIARY_LEDGER` are `grouping: { key: 'accountId' }`; `JOURNAL_BOOK` and the trial balance stay `null`. `toISOString` appears in the engine **only inside comments saying it was not used**, and `journal-lines-detail.ts` imports `toJalali` — the ت۲۸-class date trap was avoided where it mattered most. | same |
| ✅ no residue from the worker's «temporary checkout» | Its report described diffing the trial balance «via temporary checkout to parent commit and back», which in a **shared** checkout would be alarming. It was not a HEAD move: the most recent `checkout:` entry in the reflog is **2026-09-13**, weeks old, and `git stash list` holds only a pre-existing unrelated payroll WIP. So the comparison was path-scoped (`git show`/`checkout -- <path>`), not a detached HEAD. Working tree afterwards holds only other sessions' known files. | same |
| 🔴 **the worker's two «wrong» numbers were both right, and one of them corrects this pack** | It reported **8** journal entries where my own dispatch prompt (inheriting `BZR-M8` and `BZR-M9`) said **9**, and flagged it as immaterial. My `psql`: `JournalEntry` across **all organizations** = **9**; for the **sample org alone** = **8** (6 `DRAFT` + 2 `FINALIZED`). 🔴 **So «the sample org has 9 journal entries» has been wrong in this pack for three sessions** — it is an all-orgs count attributed to one org. Both sessions measured truthfully and mislabelled the scope. Corrected in «Live dev fixture state» below. → **Fifth consecutive session in which chasing a worker's odd number cleared the worker — and the first in which it corrected the pack instead.** | same |
| 🔴 **«a correct دفتر کل here has 3 groups» is also wrong, and it would have burned card 31** | The worker reported 3 groups only when `DRAFT` is explicitly included, and **2** under the default status set. My `psql` confirms the substance independently: **3** distinct accounts carry movement across any status, **2** excluding `DRAFT` — and ت۳۹ excludes `DRAFT` by default. So under default parameters a **correct** دفتر کل against this fixture has **2 groups**, and my own `curl` runs returned exactly 2. 🔴 **This was the bold, red, «tell every card this» figure in `BZR-M9`'s handoff, and I repeated it in my dispatch prompt.** A verifier told «3 groups» would have read a correct 2-group report as a defect — the precise failure the note existed to prevent, inverted. Corrected below. | same |
| ✅ **CLOSED by card 31 / `BZR-M11`, in the affirmative — `statuses` IS honoured.** The reading below conflated group-count invariance with the parameter being ignored; the **footer** is what moves. Measured by me over `curl` as `admin@sample.local`, Gregorian `2026-01-01..2026-12-31`: default → `data.meta.statuses` = «بررسی‌شده، تأییدشده، قطعی‌شده» and footer `turnoverDebit/Credit 500000`, `closingDebit/Credit 1500000`; with `statuses: ["DRAFT","REVIEWED","APPROVED","FINALIZED"]` → footer `3740000` / `1340000`. The card-31 verifier reported the identical figures independently and confirmed the same on `GENERAL_LEDGER`. 🔴 **The group count staying at 2 either way is correct and is not evidence of anything** — the ledgers emit a group per account with movement *ever*, so only the amounts move. Note the path is `data.meta.statuses`, not `meta.statuses`. The original note, for the record: | Passing `statuses: ["DRAFT", …]` explicitly to the run endpoint did **not** change my group count (2 either way), although `statuses` is the correct parameter key (`ledgers.ts:33`, `trial-balance.ts:71`) and `meta.statuses` correctly prints the **default** set («بررسی‌شده، تأییدشده، قطعی‌شده») when none is passed. Whether the explicit parameter is honoured is therefore **unproven in either direction**, and it belongs to cards 26/27, not to card 36. I stopped rather than explore further (§۱ rule 2). **Card 31 should settle it**: print `meta.statuses` for a run that passes `DRAFT` and confirm it differs. | same |
| ⚠️ the group count is insensitive to the date range — upstream, not card 36 | A range matching nothing (Gregorian `1990-01-01..1990-12-31`) still returns **2 groups with a footer of 0**, while `2026` returns 2 groups with a non-zero footer. So the ledgers emit a group per account with movement *ever*, at zero amounts, rather than only accounts with movement *in range*. `includeZeroRows` exists on the trial balance (`trial-balance.ts:79`) but not in the ledgers' `COMMON_DATE_AND_STATUS`. **Card 36 did not cause this** — it only groups whatever rows arrive, and row ۴'s byte-identical trial balance proves it changed no row selection. Recorded so card 31 reads neither the zero-amount groups nor the constant count as a regression. | same |
| ⚠️ **the API takes Gregorian dates, and nothing says so** | I first ran the report with `dateFrom: '1405-01-01'` and `meta.dateRange` came back «۷۸۲/۱۰/۱۰ تا ۷۸۵/۱۰/۰۸» — a Jalali string fed in, treated as Gregorian, converted again. My own mistake, caught by reading `meta`, and no magnitude I report rests on it. But **a run endpoint that silently accepts `1405-01-01` and reports year ۷۸۲ will do this to a person too**, and ت۳۹ put the effective basis in `meta` precisely so a wrong run is visible. Not card 36's file and not a defect in its work — a candidate for a validation card in a later wave. | same |
| ✅ card 36's deviation accepted — it **protected** a read-only file | Its first implementation threaded the new `line` field through `RolledUpRow` in `rollup.ts`, which the card marks read-only. **It reverted that itself** and built a side `Map<accountId, …>` inside `runner.ts` instead. Verified: `rollup.ts` is absent from both commits. Correct call, reported rather than silent. | same |
| ✅ card 36's improvement accepted, and it caught a **latent** bug | Making `code` hold the real account code (Finding 2's fix) exposed that `rollupToLevel`'s unconditional `code.localeCompare` sort would have scrambled دفتر روزنامه's chronological order — previously masked because `code` held the document number. Since `rollup.ts` is read-only here it added `restoreLineOrder` in `runner.ts`, applied **only** when the dataset carries line-level rows, plus two tests against an adversarial fixture (descending codes vs ascending document order). 🔴 **For a statutory chronological register this is the difference between a دفتر روزنامه and a list**, and nothing in the card asked for it. Row ۴'s byte-identical trial balance confirms account-aggregate reports are untouched. | same |
| ✅ a second worker improvement | A generic `buildGroups` test driving a **synthetic multi-row group** (grouping by `name` rather than `accountId`), because `GENERAL_LEDGER`/`SUBSIDIARY_LEDGER` reuse card 26's pre-aggregated `JOURNAL_LINES` dataset and so produce structurally **singleton** groups against this fixture. Without it, the multi-row grouping path — the whole point of the card — would be proven by no test and no live run. Good instinct: it noticed its own acceptance rows could not exercise the mechanism and closed the gap. | same |
| fixtures undisturbed (rule 4) | `User` still **6**. `ReportDefinition` still **8**, no new row and no migration. Sample org `Account` still **366**. No entry created. | same |

🔴 **What wave 7 changes about the verdict on ت۴۸.** The split verdict now resolves in the engine's
favour, and both halves are measured rather than asserted: the surfaces were already generic (card 32,
zero renderer and zero API files for reports two through four) and **the dataset/runner contract is now
generic too** — grouping is implemented and a line-level row shape exists, at a cost of **5 files
inside one card's own paths and nothing outside them**. Card 36's row ۱۰ passing is the second
independent measurement of ت۴۶. ت۴۹ is whole; ت۵۲ has met real grouped data for the first time.


## Manager verification log — `BZR-M11`

| what | observed | when |
|---|---|---|
| `db` checked **separately** before dispatching wave 8 — **seventh check, and it was DOWN** | `atlas-bazaar-dev` was `Up 12 minutes` while `atlas-postgres-dev`, `atlas-core-dev`, `atlas-redis-dev` and `atlas-minio-dev` were all `Exited (0) 6 hours ago`. 🔴 **The app had been answering with no database behind it** — ت۲۸ in its purest form. Seven sessions, seven checks, **four** have now found it down, so this is the majority case, not the exception. `up -d bazaar` brought the chain up; all four report healthy. | 1405/07/13, before wave 8 |
| fixture numbers re-measured from `psql` rather than inherited | `JournalEntry` in the sample org **8**, across all orgs **9**, `ReportDefinition` **8**, `User` **6**, sample-org `Account` **366**. 🔴 **`BZR-M10`'s two corrections hold under independent measurement.** The ۳۶۶/۳۶۴ and ۸/۹ distinctions are real and the scope labels are now right. | same |
| wave-8 preflight over card 35's paths | `preflight.sh` with seven paths: **8 checks, 0 failures.** ✅ **I did not pass `--port`** — the slip `BZR-M9` and `BZR-M10` both made. Not passing a flag is a weak kind of fix; the durable one is still the script's `--help`, which currently documents `--port 3012` in its example with **no word about it being for a new app**. Confirmed by reading it. | same |
| 🔴 preflight-beyond found **one real card defect — the fifth consecutive wave** | Card 35 required `Scope: all 27 workspace projects` in **six** places and told the worker to stop if N fell far below 27. I counted the `pnpm-workspace.yaml` globs: `apps/*` **10** · `packages/core/*` **24** · `packages/aatilis/*` **7** · `packages/ai-print/*` **4** · `services/*` **3** → 48 + the root = **49**. `AGENTS.md`'s «Sanity check» carries the same 49 and says explicitly that the old 27 is **«worse than useless»**, because a real clobber down to ~30 still reads as healthy against a threshold of 27. The handoff repeated 27 too. Corrected in the card and in this pack **before** dispatch (`033f3fb5`). → **Five waves, five defects found by checking what preflight cannot. And this one is the same failure mode as `BZR-M10`'s two wrong fixture numbers: a figure repeated across sessions instead of re-measured.** | same |
| ✅ the «reserved seam» check, run again, clean again | `grep` for `کارت ۳۵` / `card 35` across `apps/bazaar`, `packages/core`, `pnpm-workspace.yaml`, `.npmrc`, `docker/.npmrc` → **no match**. Card 35's prohibitions fall on no file reserving a seam for it, so hardening them in the dispatch prompt was actionable. **Second consecutive clean result** — the check keeps costing two commands and keeps converting an unknown into a known. | same |
| 🔴 a **second** real card defect, this one in a `must:` | Card 35's `must:` says to **stop** if `docker ps --filter status=restarting` shows anything. `atlas-kalapix-api-dev` was `Restarting (1)` minutes before dispatch — a crash loop that belongs to kalapix and has nothing to do with a lockfile. Left as written, the card would have halted on a condition it does not own. Neutralised **for that container only** in the card's amendment: report it in one line and continue; the stop condition is for something *this* card or a concurrent build caused. | same |
| 🔴 card [35](./cards/35.md) verified against the repo, not from its report | `git status --porcelain pnpm-lock.yaml pnpm-workspace.yaml apps/bazaar/package.json .npmrc docker/.npmrc` → **empty**. `HEAD` still my own `033f3fb5`, so the worker committed nothing, as the card requires on a pass. `grep '^Scope:' /tmp/lockcheck.log` → **`Scope: all 49 workspace projects`**, matching my count exactly. `apps/bazaar/node_modules/@atlas/print` → symlink to `../../../../packages/core/print`. **`npx tsc --noEmit` re-run by me in `apps/bazaar` → exit 0, zero output.** | 1405/07/13 |
| ✅ the worker's own addition was the right instinct, and I confirmed it | Row ۷'s `tsc` only proves resolution if something actually imports the package. Unasked, the worker checked for a real consumer; I confirmed it independently — `apps/bazaar/components/reports/report-view.tsx:10` imports `PrintDocument` from `@atlas/print`. **So the clean typecheck is genuine proof the symlink resolves through the real toolchain**, not a vacuous pass. It also correctly read `ERR_PACKAGE_PATH_NOT_EXPORTED` from a `node -e` attempt as the package exporting raw TypeScript, not as a defect. | same |
| ✅ what card 35 actually settles | The lockfile card 28 rewrote **installs cleanly across all 49 workspace projects and is not stale**. `AGENTS.md` rule 3 means a broken lockfile is invisible on this laptop and surfaces first on a build server, where it is expensive — so the value here is entirely in having run it. **Cost: one worker, 68 seconds of install, zero commits.** | same |
| ⚠️ kalapix — the question `BZR-M10` escalated is **already closed, by a rule change** | `~/projects/AGENTS.md` rule 2 was rewritten by Saeed on **1405/07/08**: kalapix is **no longer always-on**, it is moving to production, and the requirement keeping its dev stack up «came from a source that has since expired». Its 8-day downtime is cited there as *evidence the rule was stale*, not a problem. 🔴 **So a handoff item asking Saeed to decide had been decided two days before I read it.** The same rule records `atlas-kalapix-api-dev`'s self-crash (code 243) as kalapix's own business. `up -d bazaar` restarted it again as an unavoidable `depends_on` side effect. ⚠️ `dev_stack.py` still hard-codes kalapix in its refusal list and lives in `aatilis_ops`, so it is stale and not this repo's to fix — `AGENTS.md` says so. → **Before escalating an inherited open question, check whether the rule it depends on changed.** | same |
| ⚠️ `ledger.sh` leaves a lock file behind | `docs/core/ops/ledger/sessions.jsonl.lock` — zero bytes, untracked — survives a completed `claim`. Harmless (my `BZR-M12` row landed) but it is untracked noise in a checkout where several sessions already have to tell their own files apart. Retro candidate, in `scripts/ops`, not this phase's code. | same |


### Wave 8 — card [31](./cards/31.md), and what step 3 actually proved

| what | observed | when |
|---|---|---|
| ⚠️ the verifier hit its **60-turn limit**, not an API cap | Resumed with `SendMessage` from where it stopped, first instruction «persist what you have already proven to disk before anything else» — it had no `Write` tool, so a `Bash` heredoc to `/tmp/card31-findings.md`, appended per row from then on. It finished on the second leg: **80 tool uses, 148k tokens, 14 rows confirmed.** → **A turn limit is not a cap and is not a failure. Resume the same agent, and make «write down what you have» the first instruction** — the same rule the cap already had, for a different reason. | 1405/07/13 |
| 🔴 **row ۲ب — REFUTED as worded, and the wording was never achievable.** The step's single most load-bearing §۴-۱ claim | The row demanded card 32 add «one dataset file, one definition file and two lines in a barrel — and **nothing** under `components/reports/`, `app/api/` or **the rest of `lib/accounting/report/`**». Verified by me with `git show --stat` on all four commits: `e00f23e9` = 1 dataset file (129 lines). `29f2e5ef` = `catalogue/ledgers.ts` (146) **+ `catalogue/index.ts` +4 + `runner.ts` +7**. `e10fa1bb` = the ledgers route pages + `config/menu.ts`. `1cb8e0a6` = 3 lines in `ledgers.ts`. **So two sub-claims fail: the barrel moved +4 lines, not 2, and `runner.ts` — squarely «the rest of `lib/accounting/report/`» — was touched.** 🔴 **But `runner.ts` is a seam card 26 deliberately reserved for card 32**, and `BZR-M9`'s trap 3 already recorded exactly that: card 32 forbade a file in which card 26 had reserved its line. The acceptance row was written as if that seam did not exist. I read the 7 lines: a single `case 'JOURNAL_LINES_DETAIL'` in the dataset-resolution switch, carrying a comment pointing at card 26's own «card 32's reports fill this in», and self-disclosed as a documented deviation in the commit message. The barrel's +4 is 1 import + **3** definition rows, because card 32 added **three** reports, not one — and the barrel's own comment invites it. | same |
| ✅ **so the §۴-۱ claim stands, restated honestly** | **A new report on this engine costs: one dataset file, one definition file, one `case` in the dataset switch, and one row per report in the catalogue barrel — and touches ZERO renderer files and ZERO API route files.** That is what was measured, twice (card 32 and card 36), and it is still a strong result. What is **not** true, and should never have been written into an acceptance row, is «nothing outside two files»: registration is not leakage, and the registration seam was designed in by card 26. → **When an acceptance row states a file-count invariant, check it against the seams earlier cards reserved. ت۴۶ needed restating, not defending.** | same |
| 🔴 **row ۸ب — NOT PROVEN, and the verifier found it is structural, not a narrow fixture** | `BZR-M10` recorded that every group is a singleton «against this fixture». The verifier went further and I confirmed it: `datasets/journal-lines.ts` runs `db.journalLine.groupBy({ by: ['accountId'] })` — collapsing to one row per account **in SQL** — while `GENERAL_LEDGER` and `SUBSIDIARY_LEDGER` declare `grouping: { key: 'accountId' }`, i.e. the report groups by the exact key the dataset already aggregated on. 🔴 **A multi-row group is therefore mathematically impossible on that dataset for ANY fixture, not just this one.** Meanwhile `JOURNAL_BOOK` uses the row-level dataset (`findMany`) but declares `grouping: null`. **The one combination that would produce a multi-row group — row-level dataset plus `grouping: {key:'accountId'}` — exists in the code and is wired nowhere.** Consequence: ت۵۲'s doubled-sum failure mode **cannot be exercised against any live report output today**, and card 36's grouping implementation is live-exercised only in its degenerate case; its sole multi-row coverage is one synthetic unit test. → **س۶ for Saeed** (below). Not a defect I can name without the spec's intent. | same |
| ⚠️ row ۱۱'s negative half is untestable, and the verifier correctly refused to fix that | «no warning on `nature: 'NONE'` rows» cannot be observed: my `psql` → `DEBIT` **276**, `CREDIT` **134**, `STRICT_DEBIT` **2**, `NONE` **zero**, across all organizations. The card's `must:` forbids creating data, so it said so and stopped — the right call. Also worth knowing for later: the `nature` enum carries `STRICT_DEBIT`, which no acceptance row in this step mentions. | same |
| ✅ the rest of card 31 — 14 rows confirmed on `curl`/`psql`/`node`/`git`/`tsc`/`vitest`, zero browser | Rows ۱ (static half), ۲, ۲ج, ۳, ۴, ۵, ۶ (footer invariance), ۷, ۸, ۹, ۱۰, ۱۱ (positive half), ۱۱ب (xlsx half, row flipped to `DRAFT` and **restored**, restore confirmed), ۱۱د, ۱۱ج, ۱۲, ۱۳, ۱۴. Headlines: **the tenant boundary is structural** — آوین's `organizationId`/`bookSetId` injected into both the `run` body and the export query string produced **byte-identical** output both times (`cmp` clean), while a genuinely different user returned a genuinely different result; **xlsx amount cells are `t:'n'`**, so they sum; **`tsc` exit 0 and `vitest` 37 files / 343 tests green**; **no PDF library anywhere**. | same |
| ⚠️ row ۶ could not show a row-count **increase** across levels | Row count stayed 2 for کل → معین → تفصیلی. Same root cause as ۸ب — the dataset is pre-aggregated per account, so changing level cannot add rows on this data. Footer invariance, which is the half that matters for §۴-۲, **was** confirmed. Not a defect in card 28. | same |
| ✅ **my own stated count was right, and the verifier's differed because its regex did** | It reported «3 comment-only matches» for row ۱۱د against the «1» I wrote into the card. Re-run without the `head` that could have truncated me: `grep -rniE 'draft\|پیش‌نویس\|status\|account\|journal' packages/core/export/src/ \| wc -l` → **1**, `types.ts:4`. The verifier had reconstructed its own accounting-term pattern rather than using the card's, so the two numbers answer different questions. **The pass condition — zero matches in code — holds either way.** → **Chasing a worker's odd number cleared the worker six sessions running; this is the first time it cleared the *manager* instead.** | same |

🔴 **What step 3 ends with.** Four reports run on one engine; the engine's grouping is implemented and
its degenerate path is untouched; the export seam never leaked a library into the app; the tenant
boundary is structural, not filtered; and every number on screen, in the `run` payload and in the
`.xlsx` agrees. Two honest gaps go forward: **§۴-۱'s cost is four touch-points, not two** (restated
above, and ت۴۶ should be read that way from here on), and **no live report can currently produce a
multi-row group**, which leaves ت۵۲ proven only by a unit test.

## Open questions — for the manager to put to Saeed. Nothing in this pack blocks on them.

**س۳ — ✅ CLOSED** by Saeed, 1405/07/09 → **ت۵۳** and **ت۵۴** above. The question was asked as a
private-vs-shared boolean and the answer was bigger than that: a saved report has a **draft state**,
and an exported draft carries a «پیش‌نویس» watermark. `isShared` was the wrong shape for the question
(manager's note: that framing was his, not the architect's). Landed as card [33](./cards/33.md)
(the column, while the table is still empty) and card [34](./cards/34.md) (the generic watermark),
consumed by cards 28 and 29.

**س۴ — ✅ CLOSED** by the manager, 1405/07/09: **yes, but at retro, not in this pack.**
`scripts/ops/**` is the manager's path, not a worker's. Left as written below for the record; **no
card in this pack acts on it.**

**س۴ (for the record) — should this step add a maturity-ledger row for reporting?**
`./scripts/ops/ledger.sh best reports` returns **`unknown`** — there is no row for reporting at all
(brief §8), which is why this step had no ledger-blessed copy reference and needed a scout. After this
step, `bazaar/accounting-reports` would be the repo's first real answer to "where do I copy a report
from". Adding the row is an ops decision (`scripts/ops/**` is the manager's path, not a worker's), and
the honest level to claim is **L2 / local** — the same as `bazaar/accounting-ledger` — until phase 25's
Playwright card. Not this step's job to raise; this pack does not claim otherwise.

**س۵ — ✅ CLOSED** by Saeed, 1405/07/07: **`nexus` stays, and the npm registry is that same mirror.**
The repo `.npmrc` and `docker/.npmrc` already encode exactly that, so **the answer required no file
change at all** — it released a blocker rather than creating work. `~/.npmrc` pointing at
`registry.npmjs.org` is a **host-level leftover outside this repository** and is explicitly not this
phase's business; for pnpm a project-level `.npmrc` outranks it, so an install from the repo root
resolves through nexus regardless. Card [35](./cards/35.md)'s step-1 stop condition was released in
the card itself by manager `BZR-M10`, which also means the card is now **only** what it was always
really for: does that lockfile install across all 49 workspace projects, and does `@atlas/print`
resolve from `apps/bazaar`? 🔴 **Sequencing note, and it is a real constraint rather than caution:**
card 35's own `must:` forbids running concurrently with a build, and its row ۷ runs
`npx tsc --noEmit` inside `apps/bazaar` — the same tree card [36](./cards/36.md) is working in, and a
repo-root `pnpm install` relinks `node_modules` under a concurrent `vitest`/`tsc` run. So `BZR-M10`
dispatched it **after** card 36 closed, not alongside it. The original text is kept below for the record.

**س۵ (for the record, as `BZR-M9` left it) — which npm registry is the intended steady state?**
Raised non-blocking by `BZR-M8`; **`BZR-M9` confirmed it is live** and it stopped card 35 on step 1.
Repo `.npmrc` and `docker/.npmrc` both point at the nexus mirror; `~/.npmrc` points at
`registry.npmjs.org`. Put to Saeed in chat on 1405/07/12; **unanswered at handoff.** Card 35 cannot
run steps 2–8 until it is answered, so the lockfile card 28 rewrote is **still unvalidated**. Only
`scripts/dev/set-npm-registry.sh` may change it — never a hand-edit of one file, which is how they drift.

**س۶ — ✅ CLOSED** by Saeed, 1405/07/14 → **ت۵۵** below. He chose **both forms**: the current
per-account summary stays, and the line-level دفتر کل is added beside it. He also closed phase 24
here — **step 4 gets no pack in this phase.** So the line-level form is a carry-forward, recorded in
the table below and in [`ROADMAP.md`](../../ROADMAP.md) row ۲۴.

**ت۵۵. دفتر کل ships in both shapes: the per-account summary (today) and a line-level form with a
running balance beside it.** Saeed's answer to س۶, 1405/07/14.
The line-level form is **not a new engine** — it wires the combination that already exists in the code
and is currently connected to nothing: the row-level dataset (`datasets/journal-lines-detail.ts`, built
by card 32 for دفتر روزنامه) plus `grouping: { key: 'accountId' }`. The summary is not replaced,
because it is the compact view and it is what تراز آزمایشی shares a shape with.
🔴 **And this is the only thing that can give ت۵۲ a live proof.** ت۵۲ says a grouped report exports as
flat detail rows and subtotal rows never become xlsx rows; its doubled-sum failure mode cannot be
exercised by any report that exists today, because no live report can produce a multi-row group. The
card that wires this combination is therefore also the card that turns ت۵۲ from one synthetic unit test
into a measured property. **Whoever writes that card must carry that acceptance row.**

| carried forward | to | why not now |
|---|---|---|
| **line-level دفتر کل / معین / تفصیلی** — postings per account with a running balance, as a second report or a parameter beside the summary (ت۵۵) | whichever step next opens the accounting suite | Saeed closed phase 24 at the end of step 3 (1405/07/14). The dataset and the grouping implementation both exist and are tested; what is missing is one definition that combines them, plus ت۵۲'s acceptance row on the export |

**س۶ (for the record, as card 31 and `BZR-M11` left it)**

- 🔴 **س۶ — from card 31, and it is a product question, not a bug.** `GENERAL_LEDGER` and
  `SUBSIDIARY_LEDGER` today return **one row per account** (the dataset aggregates in SQL on
  `accountId`, and the definition then groups on the same key), so a «group» never has more than one
  line. A statutory **دفتر کل** normally shows, per account, the individual postings with a running
  balance — which is what the row-level dataset (`journal-lines-detail.ts`, built by card 32 for
  دفتر روزنامه) would give, combined with `grouping: { key: 'accountId' }`. **That combination exists
  in the code and is wired nowhere.** So: is the current per-account summary the intended دفتر کل, or
  is the line-level form the target? The answer decides whether this is a step-4 card or nothing at
  all. **Nothing in step 3 blocks on it** — four reports work as built. Consequence either way: ت۵۲'s
  doubled-sum failure mode has **no live report that can exercise it**, so it rests on one synthetic
  unit test until this is settled.
