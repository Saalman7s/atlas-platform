# Card 22b re-run — rows 4 and 8 (BZR-M24)

## Row 4 — OPEN_PERIOD_IN_PAST recipe, org C (super-admin@phase19.verify.local)

SUPER_ADMIN now exists (card 19c), org A at login; switched active org to org C via
`POST /api/organizations/active {"organizationId":"70e68cb1-..."}` -> 200.

Followed VERIFY_ENV.md's recipe literally:
1. `POST /api/periods {"jalaliYear":1405,"quarter":2}` -> 201, created period
   `14988742-2d3e-4f84-9b89-a4f0abe32e6a` (status OPEN).
2. `POST /api/periods/14988742.../close` -> first attempt 422
   `{OPENING_SEED_MISSING, PERIOD_END_SNAPSHOT_MISSING}` (not anticipated by the
   recipe text — org C had never had a valuation snapshot before). Created both via
   `POST /api/inventory/valuation` (asOf=2026-06-22 basis=OPENING_SEED -> 201 matching
   period.startDate exactly; asOf=2026-09-22 basis=PERIOD_END -> 201 matching
   period.endDate exactly). Retried close -> 200, status CLOSED.
3. `GET /api/periods/14988742.../reopen` (preview) -> warning `LATER_PERIOD_CLOSED:1405-3`
   (org C's own Q3 CLOSED period), no blockers.
   `POST /api/periods/14988742.../reopen {"acknowledgedWarnings":["LATER_PERIOD_CLOSED:1405-3"]}`
   -> 200, status OPEN, reopenCount=1.

psql after step 3: org C AccountingPeriod = [Q2 OPEN (just reopened), Q3 CLOSED,
Q4 OPEN (future startDate, pre-existing, card 19b)] — **two simultaneously-OPEN
periods**, not one.

Then "«دورهٔ جاری»" (periodChoice=CURRENT_PERIOD) on org C's OPEN discrepancy
`62fa19de-eac9-4715-a73c-141dab1ae352`:
`POST /api/inventory/discrepancies/62fa19de.../resolve
{"kind":"WASTAGE","note":"card22b row4 rerun BZR-M24","payload":{},"periodChoice":"CURRENT_PERIOD"}`
->
**HTTP 409, action=OPEN_PERIOD_NOT_STARTED** (naturalPeriod=1405 Q3, targetPeriod=1405 Q4) —
**NOT** `OPEN_PERIOD_IN_PAST` as the card's pass line expects.

Root cause (read in `lib/inventory/resolution-period.ts:94-99`, `latestOpenPeriod`):
it picks the OPEN period with the **latest `startDate`** among ALL periods with
status=OPEN. Org C's pre-existing Q4 (card 19b, OPEN, not-yet-started, from the
fixture) has a later `startDate` than the just-reopened Q2 — so `latestOpenPeriod`
always returns Q4, never the reopened older period, regardless of how old the
reopened period is. The recipe's own prediction ("latestOpenPeriod ... is that
older, now-reopened ف۲") does not hold on *this* fixture, because it was written
without accounting for org C already carrying a not-yet-started OPEN period
(added later by card 19b) that will always out-rank any older period a user
reopens by this `startDate`-max rule. **`OPEN_PERIOD_IN_PAST` therefore remains
unreachable on org C as currently seeded** — same blocked outcome as before 19c's
SUPER_ADMIN was added, just for a different reason (previously: no SUPER_ADMIN;
now: SUPER_ADMIN exists but the period-choice logic can never select the reopened
period as "latest" while Q4-not-started exists).

VERDICT row 4: **NOT PROVEN** — `OPEN_PERIOD_IN_PAST` was not observed; the actual,
literal response was 409/`OPEN_PERIOD_NOT_STARTED` (same action as row ۲, same
discrepancy-resolution target). This is a VERIFY_ENV recipe/fixture gap, not a
code bug in `decideResolutionPeriod` (its own code comments at lines 30-36 document
`open-period-in-past` as reachable only "while [the natural next period] stays
CLOSED" — org C's Q4 is OPEN, not CLOSED, so the precondition the code itself
documents for that branch was never met here). Reported literally per the card's
own instruction ("write «unobserved...» ... and move on" was for the *no-SUPER_ADMIN*
case; this is a different, newly-discovered gap — recording it in full rather than
silently reusing that old escape line).

Restoration: psql shows discrepancy `62fa19de` still `status=OPEN` (0 writes — the
409 response path never calls `resolveDiscrepancy`), org A periods untouched
(`ae0422d5` CLOSED Q2, `c10d936c` OPEN Q3 — identical to before this row). Org C:
re-created the deleted PERIOD_END snapshot (`reopenPeriod` step 6 deletes it) and
re-closed period `14988742...` via `POST /api/periods/14988742.../close` -> 200,
status CLOSED again. VERIFY_ENV gives no explicit "undo" step for this recipe, so
full literal restoration (deleting the period row) isn't possible — no `DELETE
/api/periods/:id` route exists. Final org C period layout is therefore **three**
rows instead of VERIFY_ENV's documented two: `14988742...` (1405 Q2, CLOSED, newly
created by this row), `e4430144...` (1405 Q3, CLOSED, unchanged), `c937fe24...`
(1405 Q4, OPEN not started, unchanged) — behaviourally identical to the pre-row-4
state (natural period = Q3 CLOSED, latestOpenPeriod = Q4 OPEN-not-started, same as
before), but with one extra CLOSED period on org C that was not there before.
Switched super-admin's active org back to org A afterward (cosmetic, its home org;
does not affect any other session).

## Row 8 — manager untoggles freebie line, now with non-zero Product.price (card 19c)

Prices confirmed non-NULL via psql (org A, all 6 products), e.g.
`VF19A-00001 (ee44a62c-...) price=30000`. `PriceCampaign` count for org A = 0 (no
active campaign to interact with the price).

Built a freebie draft via `POST /api/invoices/autosave` (admin@phase19.verify.local
cookie, mimics real 1-min autosave) with product `ee44a62c-97d8-4c0f-a42b-030517590587`
(VF19A-00001, price=30,000), qty=1, isFreebie=true -> 200, invoice
`c07f1988-7b4a-4dbb-855b-8deff987cbf4`, item `91d261b9-...` isFreebie=true,
unitPrice=0, lineTotal=0 (freebie zeroing confirmed, as expected pre-untoggle).

Browser, logged in as admin@phase19.verify.local, navigated
`/pos?resume=c07f1988-7b4a-4dbb-855b-8deff987cbf4` — resumed draft shows the line
with the «اشانتیون» badge and a «برداشتن اشانتیون» (untoggle) button, line reads
"1 × 0 تومان". Clicked «برداشتن اشانتیون».

Network capture of the triggered call:
`GET /api/pos/product-price?productId=ee44a62c-97d8-4c0f-a42b-030517590587`
-> 200 `{"success":true,"data":{"productId":"ee44a62c-...","unitPrice":30000,"discountPercent":0}}`

Screen after untoggle: line "1 × 30,000 تومان", button now reads «اشانتیون کردن»
(re-toggle-to-freebie, i.e. confirmed it flipped back to a normal line), cart
summary «جمع فاکتور» = 30,000 تومان, «قابل پرداخت» = 30,000 تومان.

Compare: `GET /api/pos/product-price` returned **30,000** = `Product.price` for
VF19A-00001 (30,000, psql, card 19c) exactly. No `PriceCampaign` row exists for
org A (count=0), so no campaign override is in play — the plain catalog price is
what both the API and the screen show.

VERDICT row 8: **CONFIRMED** — price shown (30,000) equals the API's answer (30,000)
equals `Product.price` (30,000), and it is never 0. (First run's row ۸ was "NOT
PROVEN (fixture gap)" because every org-A `Product.price` was NULL at the time —
card 19c's price fixture closes that gap; this re-run proves the pass condition
for real.)

Cleanup: `DELETE /api/invoices/autosave?tabId=card22b-row8-rerun` -> 200; psql
confirms no `Invoice` row with `number='AUTO-card22b-row8-rerun'` remains (0 rows).
No other state touched by this row.

## Final state for card 23

Org A discrepancies: `0dbdc662-5176-4f48-8e46-453681852d42` (STOCK_COUNT) — **OPEN**
(the "gate-test row" noted in the task), all others RESOLVED. Org A periods:
`ae0422d5...` (1405 Q2) CLOSED, `c10d936c...` (1405 Q3) OPEN — unchanged by this
session.

Org C discrepancies: `62fa19de-eac9-4715-a73c-141dab1ae352` (STOCK_COUNT) — **OPEN**
(unchanged, 0 writes — every resolve attempt in row ۴ returned 409 before any write).
Org C periods: **three** rows now (one more than VERIFY_ENV's documented two, see
row ۴ above for why no DELETE route exists to remove it) —
`14988742-2d3e-4f84-9b89-a4f0abe32e6a` (1405 Q2) CLOSED (new, created+closed+reopened+
re-closed by row ۴), `e4430144-8951-40c8-b047-4daf4e578079` (1405 Q3) CLOSED
(unchanged), `c937fe24-9fc5-4587-b95d-da23d642d8ed` (1405 Q4) OPEN, not started
(unchanged). Behaviourally identical to the pre-row-4 layout: natural period for
"now" = Q3 CLOSED, latest OPEN period = Q4 (not started) — same as before this
session touched anything.

super-admin@phase19.verify.local's active org was switched to C then back to A
(cosmetic, session-local, does not affect any other login).
