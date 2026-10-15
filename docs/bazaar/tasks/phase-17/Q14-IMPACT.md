# ق۱۴ impact — exact amendments to the undispatched cards

> Written by `impl-architect` for `BZR-M16`, 1405/07/23, **before wave ۳ is dispatched.**
> Cards ۰۵–۱۳ and `PACK.md` are **not** edited by this session — the manager applies these.
> English by policy; the manager translates what reaches a worker.
> New cards: [`cards/14.md`](./cards/14.md) (wave ۲ʹ, alone, before wave ۳) · [`cards/15.md`](./cards/15.md) (wave ۴, parallel with ۰۹/۱۱).

## What was measured, since three of these amendments only make sense with it

| question | answer | evidence |
|---|---|---|
| is there a senior-finance role? | **No.** `enum Role { SUPER_ADMIN ADMIN OPERATOR }` and no permission model at all — grep for `^model .*(Permission\|Role)` returns nothing | `packages/core/database/prisma/bazaar/schema.prisma:12` |
| is the highest role already gated somewhere? | Yes — `requireSuperAdmin`, whose denial text is already «فقط برای مدیر ارشد» | `apps/bazaar/lib/api-helpers.ts:120` |
| does phase 24 have books? | `JournalEntry` + `JournalLine` exist (step 2) with `BookSet`/`FiscalYear`/`Account` | `schema.prisma:1836`, `:1886`, `:1635`, `:1658`, `:1689` |
| does `PostingRule` exist? | **No model.** It is phase 24 **step 4**, which never got a pack — Saeed closed the phase at the end of step 3. Only `JournalEntry.postingRuleKey String?` was reserved | `STEP-2-PACK.md` ت۲۲ · `HANDOFF.md:240` · `ROADMAP.md` row ۲۴ |
| is there a closing (اختتامیه) / opening (افتتاحیه) entry? | **No.** Phase 24 **step 8**, explicitly deferred, and the UI says so in two places | `app/(protected)/accounting/fiscal-year/page.tsx:45` · `app/(protected)/accounting/trial-balance/page.tsx:22` |
| who writes to the journal today? | Only the two manual routes; `sourceModule` is always `'MANUAL'` and no operational module posts | `app/api/journal-entries/route.ts` · `.../[id]/reverse/route.ts` · ت۲۲ |
| does card ۰۶'s close issue any journal entry? | **Zero.** `grep -rn "Journal\|journal" docs/bazaar/tasks/phase-17/` returns nothing | run 1405/07/23 |
| are `AccountingPeriod` and `FiscalYear` the same thing? | **No** — unrelated models, no FK. `AccountingPeriod` is a Jalali quarter per organization; `FiscalYear` is per `BookSet` with its own `OPEN/CLOSED` + `closedAt` | `schema.prisma:1503` vs `:1658` |

**Consequence for ۰۴'s condition ۳:** the closing and opening entries cannot be re-issued because they were never issued. The missing piece is phase 24's — `PostingRule` (step 4) to post anything automatically at all, then the closing/opening generator (step 8). The spec already assigns it: `accounting-suite.md:522`, step ۸ row, «صورت‌های مالی + **بستن دورهٔ برگشت‌پذیر** (با فاز ۱۷ گام ۵ ادغام شود)». **Phase 17 must not hand-write a ledger.** It carries the obligation forward as `AccountingPeriod.entriesReissueRequired`, set by every reopen, cleared by phase 24 step 8.

## Amendments

**ق۷, last sentence.** Replace «**Reopening a closed period is out of scope for step 5 and no route may set `CLOSED → OPEN`.**» with «Reopening is ق۱۴: **one** route may set `CLOSED → OPEN` — card ۱۵'s `POST /api/periods/[id]/reopen`, `SUPER_ADMIN` only, after a mandatory `PeriodReopenBackup`. Every other route still may not, and ق۷'s `409` guard is unchanged while the period is closed.»

**Card ۰۶, `must:` bullet 7** (`🔴 **No route in this card may set `CLOSED → OPEN`**…`). Replace «Reopening is not in step 5.» with «Reopening is card ۱۵ and **this card must not create `app/api/periods/[id]/reopen/route.ts`** — that path belongs to card ۱۵.» Keep the rest of the bullet verbatim: no route *in card ۰۶* may set `CLOSED → OPEN`.

**Card ۰۶, `must:` the Preflight bullet.** After «a missing `PERIOD_END` `InventoryValuationSnapshot` at `endDate`» add «— on a **re-close** (`reopenCount > 0`) this snapshot is legitimately absent because card ۱۵'s reopen deleted it; the preflight still blocks, and the user re-runs card ۰۵'s `POST /api/inventory/valuation`. Do not auto-create it inside the close.»

**Card ۰۶, `must:` the Close bullet.** After «claim `OPEN → CLOSED` with `updateMany` + `count === 0` → `409`» add «; on the same `update`, when `reopenCount > 0`, leave `entriesReissueRequired` **`true`** — a re-close does not discharge ۰۴'s condition ۳, phase 24 step 8 does (ق۱۴)». And after «`createMany` the `ProfitDistribution` rows» add «— on a re-close the previous rows were deleted by the reopen, so the `@@unique([periodId, stakeholderId])` is free; if `createMany` still raises `P2002`, the period was reopened incorrectly and the close must fail, not upsert».

**Card ۰۶, `paths:`** — no change. The reopen route is a sibling file card ۱۵ owns; the pack's «owned paths (exclusive, file-level)» column for card ۰۶ should be narrowed from `apps/bazaar/app/api/periods/**` to the four files the card actually lists, so the ownership table stays disjoint.

**Card ۰۷, `decisions:`** replace `ق۵ · ق۶ · ق۷ (read ق۷ first…)` with `ق۵ · ق۶ · ق۷ · ق۱۴ (read ق۷ then ق۱۴; together they are the whole reason this card exists)`.

**Card ۰۷, `must:` the guarded-set bullet.** Append: «🔴 The guard keys on `status = CLOSED` only, so a **reopened** period (now `OPEN`) accepts writes again — which is the entire point of a reopen. Do not add `reopenCount` or `entriesReissueRequired` to the guard's condition; a reopened period is an open period.»

**Card ۱۰, `must:` bullet 2** (`🔴 **Closing is irreversible and the screen must say so before the click**…`). Replace the whole bullet with: «🔴 **The confirm dialog names the quarter and states the reopen conditions, not irreversibility** (ق۱۴): «بستن دورهٔ ۱۴۰۵ فصل ۲ — پس از بستن، بازگشایی فقط با نقش مدیر ارشد و با پشتیبان الزامی امکان دارد». **Do not write «برگشت‌پذیر نیست» anywhere on this page** — it is now false, and a false warning teaches the user to ignore the true ones.»

**Card ۱۰, `must:` — new bullet to add.** «A `CLOSED` period's page shows a **بازگشایی دوره** action, visible **only** to `SUPER_ADMIN` (`session.user.role === 'SUPER_ADMIN'`; the server gate is card ۱۵'s `requireSuperAdmin`). It opens a dialog that (a) requires a typed `reason`, (b) states that a full backup of all periods is taken automatically before anything changes, (c) lists the preconditions returned by the API as Persian findings, and (d) is disabled when any finding is present. When `entriesReissueRequired` is `true`, the page carries a standing warning: «این دوره بازگشایی شده است؛ سند اختتامیهٔ این دوره و افتتاحیهٔ دورهٔ بعد باید مجدد صادر شود — گام ۸ فاز ۲۴». **No restore/rollback button** — the backup is a readable archive, not an automated undo (ق۱۴).»

**Card ۱۰, `paths:`** — no change; `app/(protected)/periods/[id]/**` already covers the reopen dialog, which is why reopen UI is an amendment here and not a third new card.

**Card ۰۵, `must:` the `P2002` bullet.** Append one sentence: «Deleting the `PERIOD_END` snapshot of a **reopened** period is card ۱۵'s job, inside its reopen transaction — not this route's, and not through the `DELETE` endpoint this card deliberately does not build.»

**Card ۰۸, `must:` the `computed` bullet.** Append: «Include `entriesReissueRequired` and `reopenCount` in a `'snapshot'` response so card ۱۲'s report can show the same warning as card ۱۰'s page. A `'live'` response returns `reopenCount: 0`.»

**Card ۱۲** — one line to add to `must:`: «When the response carries `entriesReissueRequired: true`, render the same reopen warning string as card ۱۰. The depreciation caveat still comes from card ۰۹'s component (ق۱۰); this is a second, separate banner.»

**Card ۱۳** (blocked verifier) — add rows: a reopen attempted as `ADMIN` returns `403`; as `SUPER_ADMIN` with a closed successor period returns `409` naming that quarter; a successful reopen writes exactly one `PeriodReopenBackup` whose `payload` contains every period of the org, leaves `Σ CapitalMove.amount` per stakeholder at its pre-close value, and leaves zero `ProfitDistribution` rows for the period; a re-close then reproduces the same `netProfit` when nothing else changed.

**Cards ۰۹ and ۱۱** — no amendment needed. `config/menu.ts` gains no row (reopen is an action on an existing page) and `ProfitShareSetting` is untouched by a reopen.

## Open questions only technician ۰۴ can answer

1. **Is `SUPER_ADMIN` the right holder of «مدیر مالی ارشد»?** bazaar has three roles and no permission table. In a multi-organization deployment `SUPER_ADMIN` is the platform owner and the one role that can switch organizations — it is the highest level, but it is not literally "the shop's senior finance manager". Options: (a) gate on `SUPER_ADMIN`, zero schema change — **what cards ۱۴/۱۵ assume**; (b) add a fourth role to `enum Role`, which costs a migration, a users-page option, and a row in phase ۶'s permission table, and changes nothing else in step 5. Cards ۱۴/۱۵ are written for (a) and (b) would be a one-line change to card ۱۵'s gate.
2. **A `PAID` distribution blocks the reopen — is that acceptable?** The money left through a `PaymentOut` and `CapitalMoveKind` has no value meaning "a partner gave back a distribution" (`WITHDRAWAL` means the opposite, ق۸). Cards ۱۴/۱۵ therefore **refuse** the reopen, naming the stakeholders. Since `RETAINED` is the standing practice (`BRIEF ت۹`), this should block almost nothing in practice. If ۰۴ wants it unblocked, he needs to say what the counter-event is: a reversing `PaymentOut`, a new `CapitalMoveKind`, or a manual instruction to the finance manager to settle it outside the system first.
3. **Does a reopen have to reopen the chain, or should it cascade?** Cards ۱۴/۱۵ **refuse** to reopen period N while any later period is `CLOSED`, so the user reopens newest-first (ق۲ part ۱: N+1's opening inventory is N's stored closing value). A one-click cascade reopening N, N+1, N+2 together is implementable but multiplies the blast radius of one wrong click. Confirm newest-first is the behaviour he expects.
4. **Should a reopen be time-limited?** Nothing above stops reopening the quarter of 1402 today. A rule like «only the two most recent closed periods» or «only within the current fiscal year» is one query in `reopen-preconditions.ts` if he wants it; the cards do not impose one.
