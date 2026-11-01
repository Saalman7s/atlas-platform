# Phase 19 — pre-PR verification (cards 24, 24b, 24c, 25)

Branch `bazaar/bzr-m23-phase19`, worktree `bzr-m24`, DB `bazaar_phase19_verify`, app `:4107`.

## 1. Git reality (card-audit.sh, --no-typecheck; typecheck run separately below)

- Card 24 (`accb7ae2`): **CONFIRMED clean** — all 9 files inside owned paths, no stray staged/uncommitted/untracked work. Only out-of-scope diff anywhere is `pnpm-lock.yaml` (pre-existing, not this card's).
- Card 24b (`66175d0c`): **CONFIRMED clean** — all 11 files inside owned paths.
- Card 24c (`3a74493b`): **CONFIRMED clean** — all 7 files inside owned paths (first audit run flagged `route.test.ts` as outside scope, but that was my path-spec using the exact `route.ts` filename instead of the `reports/summary` directory — re-run with the directory passes; the test file co-locates with its route, in scope).
- Card 25 (`45632d04`): **CONFIRMED clean** — all 45 files inside `apps/bazaar/**`.

No file leaks, no untracked work left behind by any of the four cards.

## 2. Acceptance tests

- **Full `npx vitest run`** (apps/bazaar, `BAZAAR_DATABASE_URL` → `bazaar_phase19_verify`): **65 passed / 2 failed files, 607/607 tests passed.** The 2 failing files are the known pre-existing `@atlas/persian-text` resolution errors (`lib/accounting/account-code.test.ts`, `lib/accounting/default-coding/default-coding.test.ts`) — unrelated to any of these 4 cards. Card 25's report claimed "15 failed | 52 passed... ECONNREFUSED" — **REFUTED as a current fact**: `atlas-postgres-dev` was already up when I ran it (confirmed via `atlas-dc ps`/`docker exec ... \l`, `bazaar_phase19_verify` exists), and running the worker's own command now gets a clean (except persian-text) result. The worker's report was accurate for the DB-down moment it was written in, but is not the state now — card-audit/manager should not read "15 failed" as a live blocker.
- **`cd apps/bazaar && npx tsc --noEmit`**: **CONFIRMED** — only `lib/sponsor/import-roster.ts(21,31): error TS2307 Cannot find module '@atlas/excel-import'`, the documented pre-existing error. No new errors.
- **Browser flow on :4107**, logged in as `admin@phase19.verify.local`:
  - Product create dialog: title **"ایجاد کالای جدید"**, no supplier control anywhere in the form — **CONFIRMED** (card 24).
  - Sidebar "کالاها", products list, "کالای جدید" button, POS, returns table header "کالا" — all read **کالا**, no **محصول** visible anywhere I looked — **CONFIRMED** (card 25). Grep-residual claim (1 hit, a code comment) not independently re-verified beyond reading the diff; plausible from the commit diff.
  - Sale: added product `کالای تست کارت ۲۴ بی‌تأمین‌کننده` (VF19A-00008, confirmed `supplierId` NULL in `Product` table) to cart on POS, submitted → `POST /api/invoices` → **201 Created** (invoice #3), paid cash. psql: `InvoiceItem.supplierId` for that line is **NULL** — **CONFIRMED** (card 24b).
  - Return: opened invoice #3 in مرجوعی, returned qty 1 → `POST /api/returns` → **201 Created**. psql: `SalesReturnItem.supplierId` for that return row is **NULL** — **CONFIRMED** (card 24c).

## 3. Obvious neighbour

Login (`admin@phase19.verify.local` / `Phase19Verify#1405`) still works and lands on `/pos` — unaffected by any of these 4 cards. POS price lookup, cart totals, and the payment dialog (cash) all functioned normally with a supplier-less line, including the payment POST (`201`) — the supplier-optional change did not silently break the rest of the sale pipeline.

## 4. Claims vs reality

- Card 25 report: "Full suite: `15 failed | 52 passed` — failures are all DB-connection errors... Pre-existing, not caused by this card." — **This was true at report time but is NOT the current state**: with the DB up, full suite is 607/607 passing (minus the 2 unrelated persian-text files). Flagging so the manager doesn't carry a stale "15 failed" into the PR description.
- All other claims in card25.md and the ownership-table one-liners for 24/24b/24c checked above match observed reality.

## Verdict

**PASS** — all 4 cards (24, 24b, 24c, 25) hold up under git-reality, acceptance-test, and live-browser re-checks. No blockers found for the PR.
