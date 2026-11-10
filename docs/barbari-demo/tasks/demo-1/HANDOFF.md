# HANDOFF — BRB-M1 → BRB-M2 (دموی سامانه‌ی مدیریت بارنامه)

> **Date:** 1405/08/19 (2026-11-10). Context reached 200k, so this is a handoff, not the end of the work. Source: live repo state at `e748157e`, plus card 23 running.

## Where things stand
- **App:** `apps/barname` (product-level, multi-tenant). This carrier is the first tenant (`Carrier`). Docs live under `docs/barbari-demo/` (the ledger slug, code BRB).
- **Dev:** `docker compose -f docker-compose.dev.yml up -d barname` brings it up at `http://localhost:3017`, or `http://192.168.2.11:3017` on the office LAN. No external URL: the infrastructure isn't in the repo (ت۷). Production is untouched.
- **Demo data:** `demos/barbari/**` is declarative. The loader `packages/core/database/prisma/barname/seed-demo.ts` holds no customer-specific strings. Measured: 30 cities, 72 users, 19,616 waybills, 11,712 deliveries, 1,594 shortages. All `monthKey` values are Jalali (1405-05..08), and numbers use one format (`011-000001`).
- **Logins:** one per role, password `123456`. Admin `09120001000`, central office `09120001003`, issuer (Tehran) `09120001012`, city agent (Mashhad) `09120001015`. Browser notebook: `docs/barbari-demo/testing/BROWSER_NOTES.md`.
- **Cards 1–22 are done and committed** (see the PACK table; `git log --grep 'BRB-M1'`). The browser test found ten problems; all were fixed in cards 20, 21 and 22. Those fixes have **not been re-run in a browser yet**.

## Remaining work (in order, one agent at a time; PMO/Saeed instruction)
1. **Card 23** (generic auth / TS2352 in `packages/core/auth`) was **running** at handoff time. Check `git log --grep 'card 23'`. If it isn't committed, run it again.
2. **Cards 24 → 31**, in order. Text in `cards/24.md`…`31.md`, table in PACK §6.
   - 24: revert the `./demos` mount that card 22 added; run the seed from the host (ت۱۱).
   - 25: `Discrepancy.clientUuid @unique` (risk of a duplicated replay).
   - 26: Rial/number formatting and the Jalali window go to core.
   - 27: new package `@atlas/offline`.
   - 28: `DetailList`/`DetailHero`.
   - 29: `KpiCard`, the "not activated" banner, `FileUpload`.
   - 30: `OfflineIndicator` and its hooks.
   - 31: upload/presign helpers go to `@atlas/s3`.
3. **Final browser test** (one run, `impl-tester`). Results file in `$CLAUDE_JOB_DIR/tmp`. Rows:
   - issue → «ارسال شد» → «رسید به شعبه» → distribution → delivery with signature (national ID left empty);
   - receiver SMS with the `/track` link in `/dashboard/sms`;
   - Jalali monthly report;
   - no console error on dispatch/import;
   - offline: issue → «در صف» → online → exactly one waybill, plus the offline label in logs.
4. A DEMO_SCRIPT (click path for the meeting, in the order of the 13 features in Annex 1 §2), then close the ledger and report to PMO.

## Decisions made (don't regenerate them; full text in `DECISIONS.md`)
- ت۱ This is a product app, not a customer app ⇒ a new customer is a tenant. Demo Studio will later take `demos/<slug>/` as-is and promote it.
- ت۳/ت۱۱ Demo data is separate from code. The seed runs from the host via the `packages/core/database` script, with no container mount.
- ت۱۰ All external effects are off: SMS is a mock outbox, signature means "delivery witness, not a certified e-signature", settlement is labelled «نمونه».
- ت۱۲ The table «moved to core / stayed in the app / core equivalent» is the source for the final report. **Update it after cards 23–31.**
- Card 19: dispatch and Excel import show the «built but not activated» banner via `NEXT_PUBLIC_BARNAME_FEATURES`.
- Card 22: added `PATCH api/waybills/[id]` (REGISTERED→IN_TRANSIT→AWAITING_DISTRIBUTION), because dispatch is off.

## Already sent to core / still for CORE (not this domain)
- Already in core: `SignaturePad` (`@atlas/ui`), `useUrlDebouncedSearch`/`useUrlFilterUpdater` (`@atlas/ui`).
- For CORE: `dev-ctl` doesn't know barname (`~/.local/bin/dev-ctl`, outside the repo); the Metronic/keenicons theme is copied in every app (barname too); `formatCurrency`/`toPersianDigits` are duplicated across 7 apps; `PrintDocument` (`@atlas/print`) has no A5 option; `wave-runner` can't spawn `impl-metronic`.

## Open scope questions (with a proposal; for the final report)
1. Settlement formula (Annex blank 3): percentage plus a fixed amount, configurable, labelled «نمونه».
2. Paper print format (blank 2): a sample one-page A5, labelled «نمونه — بدون ارزش قانونی».
3. Daily volume of 500 (blank 1): the seed uses ~250 per working day for 3 months, as a parameter in `demo.json`.
4. Without the dispatch module, the «ارسال شد/رسید» step is a manual button. Confirm with the customer.
5. A waybill's offline provisional number is `موقت-N`; the real number is assigned at sync time.
