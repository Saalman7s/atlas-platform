# HANDOFF — bazaar / phase 24 (step 2 complete; step 3 not started)

> Written by manager session `BZR-M5` (`3b68279e`) on 1405/07/08, at **31% context**
> (310k of 1M). Previous version — step 1's handoff — is in git history.
> Next session: **`BZR-M6`**.
> ⚠️ This document is now English by policy (`docs/core/playbook/LANGUAGE.md`); its only
> reader is you. Saeed gets his report in chat, in Persian.

## Where the phase stands

**Step 1 (chart of accounts, book sets, fiscal years) and step 2 (the journal entry) are
both complete.** `main` is green: `apps/bazaar` typechecks with zero errors, the worktree
holds nothing of this phase's, and every card below has a commit. The accounting module now
goes end to end for manual entries — account tree → cost centers → journal entry API →
list/detail → entry form → status transitions → reversing entries.

**Step 3 has not been scoped.** There is no brief and no pack for it yet. That is the next
real decision, and it is the "do this first" item below.

## Cards — step 2

Full detail in [`STEP-2-PACK.md`](./STEP-2-PACK.md); cards 16–22 are one file each under
[`cards/`](./cards/). Nothing is in flight — every worker has reported and been verified.

| # | status | agent | commit | note |
|---|---|---|---|---|
| 12 | ✅ | `impl-build` | `bb0d5dab` | schema + migration: 5-state nature, `CostCenter`, `JournalEntry`/`JournalLine`, DB `CHECK`s |
| 13 | ✅ | `impl-build` | `06e9c8d9` · `4fa6047a` | pure logic, **45 vitest tests green** |
| 14 | ✅ | `impl-feature` | `5cd9c716` · `5d392222` | cost centers API + CRUD page |
| 15 | ✅ | `impl-build` | `0e20c499` | journal entry API, 17 acceptance rows |
| 16 | ✅ | `impl-feature` | `161008ac` · `80da45aa` | list + detail pages |
| 17 | ✅ | `impl-build` | `e7fe71bd` · `f22bbe57` | entry form, line grid, status actions |
| 18 | ✅ | `impl-feature` | `f0c18056` | ت۱۴-ب display flag |
| 19 | ✅ | `impl-chore` | `e332e144` | fourth chart variant renamed (ت۱۵) |
| 20 | ✅ | `impl-feature` | `74ca198a` | 5-state nature in the chart UI; dissolves old open question 1 |
| 21 | ✅ | `impl-chore` | `3d6c987b` | 🆕 seam card — mounts card 17's actions in card 16's detail view |
| 22 | ✅ | `impl-chore` | `8f1c1dbc` | 🆕 seam card — renders card 18's `SubsidiaryDisplay` |

Cards 21 and 22 were **not in the original pack**. They exist because of ت۲۷ — see Traps.

## Decisions already made — do not relitigate

ت۱–ت۱۵ are in [`STEP-2-PACK.md`](./STEP-2-PACK.md) and [`STEP-2-BRIEF.md`](./STEP-2-BRIEF.md);
ت۱۶–ت۳۲ are in the pack's decisions section. The ones a fresh session is most likely to
reopen:

- **ت۳۱ — the ledger's base unit is RIAL, not toman.** Saeed, 1405/07/08. Iran's statutory
  outputs are all rial; a toman base puts a hidden ×10 in every legal report. Toman is a
  **display** difference. ⚠️ The rest of bazaar (`Invoice` etc.) stays `Int // تومان` and
  was deliberately not touched — **the ×10 conversion belongs at the `PostingRule` boundary
  in step 4**, and it is in the pack's carry-forward table. If it is forgotten, the ledger
  is wrong by a factor of ten and **no test catches it**, because the entry stays balanced.
- **ت۱۴-ب is display-only, and this is now proven, not asserted.** The API response for the
  same entry is **byte-identical with the flag on and off** (2318 bytes, empty `diff`), and
  `showCostCenterAsSubsidiary` never appears anywhere under `app/api/journal-entries/`.
- **ت۳۲ — never write a `bigint` literal (`100n`).** The app targets `ES2017`; it raises
  `TS2737`. Write `BigInt(100)`. The `target` was deliberately **not** raised: `ES2017` is
  the platform-wide convention (etebar, mizban, vakil-yar all match, verified), the gain
  would be syntax only, and changing it is a platform decision for Saeed, not a card.
- **§۴-۲ platform policy stays in the accounting doc.** Saeed, 1405/07/07: "همین جا کافی
  است." No new policy document in `docs/core/`. Reference it; do not copy it.
- **Dev data is never wiped.** Saeed, 1405/07/07: "فعلاً هیچ — داده بماند." The cleanup SQL
  in the step-1 pack's "محیط اجرا" §5 is not run by anyone. If a card needs a blank slate,
  it gets a **new organization**.

## Live dev fixture state — read before writing any card

The pack's section "🔴 وضعیت زندهٔ فیکسچر dev" is authoritative and was updated three times
this session. Summary, because getting this wrong wastes a card:

- Org `80727180-0da7-48c8-bcf6-b1e34a90a013` (لوازم‌التحریر نمونه) now has **365 accounts,
  not 364** — one `STRICT_DEBIT` test account from card 20, plus `9901` (MOIN) from card 17.
  The **364 original rows are untouched** (verified: only the new ones have today's
  `createdAt`), so its role as the ت۱۲ witness holds.
  → **A card needing "exactly 364" must filter `WHERE "createdAt" < '2026-09-27'`, never
  `count(*) = 364`.**
- 8 journal entries exist, all balanced, three of them reversals; at least one line carries
  `costCenterId`. 3 cost centers: `287eb3bc` · `8d272761` · `95e7cc3c`.
- `showCostCenterAsSubsidiary` is `false` for all three orgs (verified with `psql` after
  card 22's testing, not taken from its report).

Logins: [`DEV_LOGINS.md`](../../DEV_LOGINS.md) — six accounts with passwords, org ids and the
login conventions. **Do not go discover the password.**

## Open questions

**None blocking.** Step 2 closed its only open question (س۱, the currency unit → ت۳۱).

What needs a decision before step 3 can be dispatched is **step 3's scope itself**, and that
is Saeed's call, not a gap I left. The pack's carry-forward table lists what is queued:
`PostingRule` + operational module wiring (step 4), treasury and cheques (step 6, and it must
carry "انتقال چک‌های در گردش ابتدای دوره" explicitly), period closing (step 8, and closing is
a **history, not a flag** — ت۱۰), reports and the 2/4/6-column trial balance, currency
revaluation (تسعیر), and attachment upload.

## Traps found this session

All four are already written into the docs that own them (commit `513c1baf`) — **read them
there, they are not repeated here**:

1. **`impl-worker-contract` §6.0 (new) — commit the implementation BEFORE running the
   acceptance test.** Three workers in a row hit their turn limit mid-acceptance holding
   finished, compiling, uncommitted work. All three prompts said "commit incrementally".
2. **`IMPLEMENTATION_MANAGEMENT.md` §2 — "send it up front" means a SEPARATE MESSAGE.**
   Measured: the constraint written into the dispatch prompt worked **0 of 3**; sent as its
   own short message after dispatch, **4 of 4**. The worker contract already contains the
   correct browser method, so this is about salience, not knowledge.
3. **`PITFALLS.md` ت۲۷ (new) — the ownerless seam between two cards.** Card A builds a file,
   card B owns the consumer but was written before that file existed. Both cards pass, `tsc`
   is clean, and the feature does not exist for the user. Happened **three times** in one
   step; cards 21 and 22 are the repairs.
4. **`PITFALLS.md` ت۱۶ (extended) — prove a negative by showing the path is absent.**
   Comparing two hashes to show a flag does not affect data was inconclusive; one `grep` over
   the write path settled it, and covers all inputs rather than one sample.

Also, from this session's own mistake, in `IMPLEMENTATION_MANAGEMENT.md` §4: **anchor a
status-table row on the card's file link, not on its number** — the number recurs in every
acceptance table, and a naive match corrupted one of card 15's acceptance rows (fixed in
`a93f591b`).

## Format change landed mid-phase — this affects how you write cards

The pack format changed on 1405/07/08 (infrastructure session, commits `3f078906`,
`2b9a2010`, `ba62fddf`). **Cards 16–22 use it; cards 12–15, 19 and 20 remain inline, and were
deliberately not rewritten.** For anything new:

- **one file per card** at `docs/<app>/tasks/<phase>/cards/NN.md`; `PACK.md` keeps only the
  shared header plus the ownership/status table
- **cards are written in English**; Persian only where it is data
- **cards never restate the worker contract** — point at it
- **a card is frozen once dispatched**; results go under `outcome:` at the end of its own
  file, never in a second `## Card N` heading

Measured on this phase: a worker executing card 16 reads ~2.9k tokens instead of ~36.8k.
Re-measure with `./scripts/ops/pack-measure.sh` before claiming any format is tighter.

## Tools and scripts created or changed this session

None created. Used: `./scripts/ops/pack-measure.sh` (new this week, from the infrastructure
session) and `./scripts/ops/ledger.sh`.

Ledger: `bazaar/accounting-ledger` recorded at **L2 / local**. Its scope grew a great deal in
step 2, but L3 requires a *repeatable* acceptance test for the whole module — the pure logic
has 45 vitest tests, while the API and UI layers were proven with manual `curl`. **The
Playwright card (first card of phase 25) is what closes L3.** Session row `BZR-M5` recorded.

## Environment

`bazaar` and `db` are both up and healthy — ⚠️ **check `db` separately anyway**; there is a
recorded case of `atlas-bazaar-dev` being "Up" and answering on `3007` while `db` was down.
Bring up by app name: `docker compose -f docker-compose.dev.yml up -d bazaar`.

Unrelated and still open, reported to Saeed twice now: **`atlas-payroll-dev` is crash-looping**
(`Restarting`). Per rule 4 of `~/projects/AGENTS.md` a restarting container is a resource
leak. Not this phase's, untouched.

⚠️ The repo root has uncommitted files from other sessions (`docker-compose.dev.yml`,
`apps/kalapix/...`, `packages/core/scraper/...`, several untracked docs dirs). **Never
`git add -A`.** They were dirty before this session and are not yours.

## Do this first

1. **Ask Saeed what step 3 is**, and get its brief. Steps 4, 6 and 8 already have carried
   rows waiting for them, but the order is his call and the pack's carry-forward table is not
   a roadmap. Do not invent a step-3 scope.
2. **Write the step-3 brief into a `STEP-3-BRIEF.md`, then hand it to `impl-architect`** —
   the same split that worked for step 2. Do not write the pack yourself; schema-adjacent
   cards need real repo discovery and rule 2 of the protocol makes that the architect's job.
3. **Whatever step 3 is, carry ت۳۱ forward into it**: the ledger is rial, operational models
   are toman, and any new boundary between them needs the ×10 written into the card.
4. When the first card with a clickable acceptance test is dispatched, **send the separate
   "no browser tools — prove it with `curl`/`psql`, defer what needs clicking" message
   immediately after `Agent`.** 4 of 4 this session; 0 of 3 when it lived in the prompt.
