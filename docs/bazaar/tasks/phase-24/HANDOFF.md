# HANDOFF — bazaar / phase 24 (step 2 complete; step 3 wave 1 complete)

> Written by manager session `BZR-M6` (`e013e612`) on 1405/07/09, at **21% context**
> (209k of 1M). Predecessor handoff: step 2's, by `BZR-M5`, in git history (`9653376c`).
> Next session: **`BZR-M7`**.
> ⚠️ English by policy (`docs/core/playbook/LANGUAGE.md`); its only reader is you. Saeed gets
> his report in chat, in Persian.

## Where the phase stands

**Steps 1 and 2 are complete. Step 3 — the report engine — is scoped, packed into 12 cards,
and its first wave has landed.** `main` is green, the worktree holds nothing of this phase's,
and **nothing is in flight**: no worker and no architect is holding uncommitted work.

Step 3 was not invented by anyone: it is `accounting-suite.md` §۹ row ۳ — `ReportDefinition` +
2/4/6-column trial balance at three levels + Excel and PDF — and Saeed confirmed on 1405/07/09
that the ten-step order is followed as written. Its input is
[`STEP-3-BRIEF.md`](./STEP-3-BRIEF.md) (manager-written), its pack is
[`STEP-3-PACK.md`](./STEP-3-PACK.md) (architect-written).

**Start at wave 2.** It is three cards, fully parallel, all unblocked.

## Cards — step 3

Full detail in [`STEP-3-PACK.md`](./STEP-3-PACK.md); every card is one file under
[`cards/`](./cards/). Step 2's cards 12–22 are all ✅ and are not repeated here — see
`STEP-2-PACK.md` and git history.

| # | status | agent used | commit | note |
|---|---|---|---|---|
| 23 | ✅ | `impl-build` | `207f627f` | `ReportDefinition` table + migration. **Manager-verified in `psql`**: 16 columns, unique `(organizationId, key)`, recorded in `_prisma_migrations` |
| 24 | ✅ | `impl-build` | `13c0be28` | `packages/core/export` — xlsx writer + generic print view. **ت۳۳ boundary manager-verified by grep: zero accounting terms in the package** |
| 25 | ✅ | `impl-chore` | `41b60dbe` · `88f8c392` | step-2 leftover closed + shared `formatRial`. Verified it did **not** widen into a repo-wide rename |
| 26 | ⬜ not started | `impl-build` | | wave 2. The engine: scope, catalogue, dataset, runner. **Grouped `ReportResult` from the start (ت۴۹)** |
| 33 | ⬜ not started | `impl-build` | | wave 2. 🔴 **must close before card 27** — see Decisions |
| 34 | ⬜ not started | `impl-build` | | wave 2. Generic watermark in `@atlas/export` |
| 27 | ⬜ not started | `impl-build` | | wave 3. The report API |
| 28 | ⬜ not started | `impl-feature` | | wave 4. `<ReportView>` + generic `[key]` route |
| 29 | ⬜ not started | `impl-build` | | wave 4. The export endpoint |
| 30 | ⬜ not started | `impl-feature` | | wave 5. Trial balance becomes real; deletes a sample-data page |
| 32 | ⬜ not started | `impl-feature` | | wave 6. The ledgers (دفاتر) — added after the pack was first written; see Traps |
| 31 | ⬜ not started | `impl-verify` | | wave 7. Independent verification of the whole step |

## Decisions already made — do not relitigate

ت۱–ت۱۵ are in `PACK.md`/`STEP-2-BRIEF.md`; ت۱۶–ت۳۲ in `STEP-2-PACK.md`; **ت۳۳ in
[`STEP-3-BRIEF.md`](./STEP-3-BRIEF.md) §7; ت۳۴–ت۵۴ in [`STEP-3-PACK.md`](./STEP-3-PACK.md)'s
decisions section.** Read them there. The ones a fresh session is most likely to reopen:

- **ت۳۱ — the ledger's base unit is RIAL** (Saeed, 1405/07/08). Still the single most
  expensive thing to forget: the toman→rial ×10 belongs at the `PostingRule` boundary in
  **step 4**, and no test catches its absence because the entry stays balanced.
- **ت۳۳ — Excel and PDF live in `packages/core/export`, not in `apps/bazaar`** (Saeed,
  1405/07/09). xlsx writer beside `excel-import`; PDF through the existing `core/print`
  browser path, so **no new PDF dependency anywhere**. bazaar's `pdf-lib` is for *reading*
  invoice PDFs and is not repurposed. Reason: etebar, mizban and payroll **each already
  declare their own `xlsx@^0.18.5`** with one-off export routes — the duplication is
  measured, not hypothetical. 🔴 **The package is a mechanism and holds no accounting
  knowledge. Verified by grep and it must stay true.**
- **ت۵۳ — a saved report has `status: DRAFT | FINAL`, and `isShared` stays beside it**
  (Saeed, 1405/07/09). They are orthogonal: `FINAL` + `isShared: false` is §۴-۱'s
  «گزارش‌های شخصی» and is inexpressible if collapsed into one flag. Two values, not four — a
  report is not a legal document with an approval chain. ⚠️ Saeed's ask was behavioural:
  unfinished work must not be mistaken for a finished report, and an exported draft says so
  on its face. On terminology the architect was explicit that it is **not confident a
  report-specific Persian term of art exists** beyond پیش‌نویس/نهایی, and deliberately did
  not invent one; changing the label is a one-file edit with no migration.
- **ت۴۹ — `ReportResult` is grouped from card 26 onward**, with the trial balance as the
  degenerate one-group case. A flat دفتر کل is arithmetically indistinguishable from the
  trial balance — shipping it flat would ship the same report twice and *disprove* §۴-۱.
- **ت۵۲ — a grouped report exports as flat detail rows** with the group as a leading column.
  Subtotal rows in the same column make the sheet **double-count** the moment an accountant
  selects the column, which destroys the one property ت۴۳ exists to guarantee.
- **ت۴۵ — the engine lives under `/api/accounting/reports/**` and `app/(protected)/reports/`
  is not touched.** That directory is the phase-9 POS sales dashboard and
  `app/api/reports/summary/route.ts` already occupies that namespace.
- **§۴-۲ platform policy stays in `accounting-suite.md`** (Saeed, 1405/07/07) — reference it,
  do not copy it. **Dev data is never wiped** (Saeed, 1405/07/07); a card needing a blank
  slate makes a new organization.

## Live dev fixture state — read before writing any card

`STEP-3-PACK.md`'s "Manager verification log" section is authoritative and was written from
`psql`, not from any worker's report. Summary:

- Org `80727180-0da7-48c8-bcf6-b1e34a90a013` (لوازم‌التحریر نمونه) now has **366 accounts**
  (it was 364, then 365, now 366 — it keeps growing as cards add test rows). The **364
  originals are still the ت۱۲ witness**. → **A card needing "exactly 364" filters
  `WHERE "createdAt" < '2026-09-27'`, never `count(*) = 364`.**
- **9 journal entries**, all balanced, three reversals, at least one line with `costCenterId`.
  3 cost centers: `287eb3bc` · `8d272761` · `95e7cc3c`. ⚠️ **Nine entries is a thin trial
  balance** — a card needing more coverage creates its own through the step-2 API.
- Org `f9cd248a-92cf-4594-9d56-eda52ffe7a48` (آوین) has 3 book sets — the only place rule 7
  (a report must not show another book set's rows) is provable.
- 🔴 **`ReportDefinition` has 0 rows**, verified 1405/07/09. This is what makes card 33's
  migration cheap. Card 33 re-checks it as its first acceptance row anyway — if a later
  session runs card 27 first, that stops being true and the manager decides, not the worker.
- Logins: [`DEV_LOGINS.md`](../../DEV_LOGINS.md). **Do not go discover the password.**

## Open questions

**None blocking.** س۱ closed in step 2 (→ ت۳۱); س۲ closed by Saeed (→ ت۳۳); س۳ closed by
Saeed (→ ت۵۳). س۴ (add a maturity-ledger row for reporting) is **the manager's, answered
yes, and belongs at retro** — `scripts/ops/**` is the manager's path, not a worker's. The
honest level to claim is **L2 / local** until phase 25's Playwright card.

## Traps found this session

1. 🔴 **`db` was down while `bazaar` reported "Up" — the second recorded instance.**
   `atlas-bazaar-dev` was `Up 4 hours` and answering on `3007` while `atlas-postgres-dev`,
   `atlas-redis-dev` and `atlas-core-dev` had been `Exited` for five hours. **Check `db`
   separately before every dispatch.** Bring back with
   `docker compose -f docker-compose.dev.yml up -d bazaar`. `nexus` also exits on its own.
2. 🔴 **A handoff must never be written while a subagent holds uncommitted work.** A fresh
   manager session **cannot `SendMessage` a previous session's in-process subagent** — that
   agent is bound to the session that spawned it. This session hit the 200k threshold while
   the architect was mid-flight and deliberately waited for it to commit rather than
   stranding the work. → the right sequence is: stop dispatching at threshold, let what is
   in flight land, *then* hand off.
3. **The API cap killed three agents mid-card this session** (one scout, one architect twice,
   one worker), and **two of them were holding uncommitted work on disk**. Resuming the same
   agent with `SendMessage` and a first instruction of "commit before anything else"
   recovered both with nothing lost. Never spawn a fresh agent for this — the cap is
   account-wide and a new agent pays the parent's context twice.
4. **An acceptance row specified as a literal `grep` makes the worker match the grep, not the
   codebase.** Card 24's row ۴ used `grep -c '"@atlas/export"'`, so the worker wrote a
   double-quoted entry into an otherwise single-quoted array — and reported it. Two such
   cosmetic leftovers are in the pack's "Loose ends" table. → when writing an acceptance row,
   grep for something the *implementation* implies, not for a spelling.
5. **`nexus` is less load-bearing than `AGENTS.md` implies.** Two independent cards ran
   `pnpm install` with `downloaded 0` — everything came from the local store. Starting nexus
   first is still the right default (you cannot know in advance whether the store has a cache
   hit), but "nexus down ⇒ pnpm stalls" is not universally true on this repo. → retro.
6. **The ledgers were missing from the pack entirely**, and only the repo showed it: a live
   `menu.ts` line promising `/accounting/ledgers` for sprint ۲۴, plus step 2's carry-forward
   row covering ledgers and trial balance together. Sent back to the architect rather than
   accepted — it became card 32, and finding it *then* rather than in wave 6 is what let ت۴۹
   change card 26 while card 26 was still undispatched.

Traps 1–4 are worth promoting into `docs/core/ops/` at retro; none is written there yet.

## Tools and scripts created or changed this session

None created. Used: `./scripts/ops/session-report.sh --self` and `./scripts/ops/ledger.sh`.

Ledger: `bazaar/accounting-ledger` remains **L2 / local**. `ledger.sh best reports` returns
**`unknown`** — there is no reporting row at all, which is why this step needed a scout
instead of a copy reference. Adding `bazaar/accounting-reports` is س۴, at retro. Session row
`BZR-M6` to be recorded.

## Do this first

1. **Check `db` separately**, then dispatch **wave 2 — cards 26, 33 and 34, fully parallel.**
   Three disjoint trees (bazaar `lib/accounting/report/`, the Prisma schema, and
   `packages/core/export/`). ⚠️ 33 and 26 share no file but **do share one `prisma generate`**
   — card 33 says how they coordinate.
2. 🔴 **Card 33 must be closed before card 27 is dispatched.** Card 27 is the first code that
   ever reads or writes a `ReportDefinition` row; ت۵۳'s column is only cheap while the table
   is empty, and trap ۱۰ makes it irreversible afterwards.
3. **Do not dispatch cards 26 and 32 near each other** — 32 owns exactly two reserved lines in
   `catalogue/index.ts` that card 26 must leave alone. They are four waves apart on purpose.
4. When you dispatch a card whose acceptance test involves clicking, **send the "no browser
   tools — prove it with `curl`/`psql`, defer what genuinely needs clicking" instruction as a
   separate message right after `Agent`**, never inside the dispatch prompt. Measured in
   `BZR-M5`: 0 of 3 inside the prompt, 4 of 4 as its own message.
5. **Verify every worker claim against the repo.** It caught weak evidence twice in step 2 and
   one wrong line number this session.
