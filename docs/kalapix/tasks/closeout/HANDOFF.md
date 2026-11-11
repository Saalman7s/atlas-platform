# HANDOFF — kalapix / closeout phase

> Written by manager session **`KPX-M6`** (`392e4c15`) on ۱۴۰۵/۰۷/۱۰ (2026-10-01).
> Predecessor: `KPX-M5`'s handoff — **rewritten**, do not go looking for it.
> Next session: **`KPX-M7`** — but see «Is there anything left?» first. There may be nothing to do.
> pack: [`PACK.md`](./PACK.md) · cards: [`cards/`](./cards/) · protocol:
> [`../../../core/ops/IMPLEMENTATION_MANAGEMENT.md`](../../../core/ops/IMPLEMENTATION_MANAGEMENT.md)

> **به‌روزرسانی KPX-M14 (۱۴۰۵/۰۸/۲۰):** فهرست `/missing-images` و شمارشش حالا فقط کالاهایی را نشان می‌دهند که `store_products."wpProductId">0` دارند (کارت ۴۰، `366f3ccd`). این یک شرط در `baseSQL` ی `listMissingImage` است که فهرست و شمارش هر دو از آن استفاده می‌کنند. مهاجرت ندارد. seed یک کالای کنترلی با `wpProductId=0` (`6260000000044`) گرفت. tsc پاس شد. تست مرورگر `flows/wave-m14.json` هم پاس شد (`bf479ebe`): «پیدا نشد» و ثبت آدرس با فاصله سالم‌اند.
> ✅ **دیپلوی CORE-M75 (۱۴۰۵/۰۸/۲۰):** فقط `kalapix-api` عوض شد، از `7ee52923751a` به `28c099ee413d`، و `:prev` همان ایمیج قبلی است. پیش از دیپلوی یک بار fetch-wp-ids زده شد (op_log#4238): matched ۵٬۲۰۸ و notFound ۲۳٬۰۶۴، یعنی بی‌تغییر. فهرست prod از ۱٬۳۸۶ به ۱٬۲۱۵ رسید و با SQL برابر است. سند: aatilis_ops `kalapix.md` بخش CORE-M75 (`59563b7`). **دامنه‌ی KPX-M14 بسته است و جانشین لازم نیست (PMO-M38).** پایان دامنه با سعید است.
> 🔴 تله: اگر fetch-wp-ids اجرا نشود، کالای تازه‌ای که شناسه‌اش هنوز ۰ است از فهرست منشی بیرون می‌ماند.

> **به‌روزرسانی KPX-M13 (۱۴۰۵/۰۸/۲۱):** خطای تکراری «آدرس تصویر» رفع و دیپلوی شد (CORE-M74). کامیت‌ها: `a2a88843` (حلقه‌ی restart ی api-dev)، `1211638a` و `fe2c52c3` (رفع)، `238d3dab` (یادداشت مرورگر و seed). علت این بود که `@IsUrl` در DTO آدرسی را که فاصله یا نویسه‌ی نامرئی داشت با ۴۰۰ ی انگلیسی رد می‌کرد. شرح کامل در `OPERATOR_GUIDE.md` بخش KPX-M13 آمده است.
> 🔴 تله‌های تازه: (۱) کانتینرهای kalapix-dev در حالت `Dead` بودند و `dev-ctl up` با خطای «marked for removal» شکست خورد. راه حل `docker rm -f` و بعد `compose up -d kalapix-api kalapix` بود. (۲) پایگاه dev ی `kalapix_db` از ۰۸/۰۳ خالی است. برای تست، seed را از `docs/kalapix/testing/seed-missing-images.sql` بزنید. (۳) `@IsUrl` در DTO جلوی هر نرمال‌سازی‌ای را که در service باشد می‌گیرد. اصلاحی که فقط unit test دارد را با curl ی زنده بسنجید. impl-verify همین را گرفت.
> کار باز KPX: پیشنهاد «فقط کالاهای `wpProductId>0`» در `/missing-images` (سعید ۰۸/۱۹ گفته «بله»، طبق کارتابل PMO) هنوز پیاده نشده است.

## Where the phase stands

**Every card in the closeout phase is now closed.** `KPX-M6` closed the last three — ۳۹, ۳۸ and ۳۵ —
each one read, audited, and independently re-verified against live state rather than accepted on the
worker's report. Two of the three needed a correction round; both corrections found real defects.

Everything that remains open is **Saeed's decision, not a card**. See «Is there anything left?».

## Cards

| # | status | agent | commit | note |
|---|---|---|---|---|
| ۳۴ | ✅ done | impl-build + detached script | — (operational) | objects **PASS** ۷۶٬۶۱۵/۷۶٬۶۱۵. See «card ۳۴'s log lies» below — still true, still a trap |
| ۳۵ | ✅ **done** (3rd attempt) | impl-build, cold | `d3e40ae7` | ۴ ledger rows. **Died twice on the previous card text — the card was the cause, not the budget.** Rewritten as `fe49c162` |
| ۳۶ | ✅ done | impl-feature | `711cae7a` `fd8c7002` `18b44ea2` `3f02e5e5` `c8d6013c` | worklist ۱٬۸۷۳. Row ۸ (screenshot) still deferred to an end-of-phase browser test |
| ۳۷ | ✅ done | impl-build | `574a9eb9` | unblocked ۳۶ |
| ۳۸ | ✅ **done** | impl-build | `1f09c3f7` + `a895ddf4` | URL fetch now validates the real `Content-Type`. The follow-up is the important one — see below |
| ۳۹ | ✅ **done** | impl-feature | `b43d7d63` | `?verified=false` no longer returns verified images |

Cards ۲–۳۳ were closed by earlier sessions; the pack's table is authoritative for those.

## What ۳۹ and ۳۸ actually fixed

- **۳۹ — a live, user-visible bug.** `?verified=false` was returning **verified** images, because
  `Boolean("false") === true`. The review queue had been silently inverted for the one value a
  reviewer is most likely to send. Verified after: API ۲۲۶۱ / SQL ۲۲۶۱ and API ۵۱٬۳۹۵ / SQL ۵۱٬۳۹۵,
  with a ۵۰-row page containing only `verified=false`. The worker's sweep found the same bug in
  **three more DTOs** the card had not named (`sites/image-fetch`, `candidates-query`,
  `candidates-facets-query`), so `force`, `iranianOnly`, `noVerifiedImage` and `liveOnWc` were all
  inverted too. No `@Type(() => Boolean)` remains in the service.
- **۳۸ — two silent-coercion holes, one of which nobody had noticed.** The URL path stored non-images
  as `.jpg`; it now validates the response's real `Content-Type` **before reading the body** and
  rejects on mismatch. The follow-up found that **the upload path's guard was unreachable dead code**:
  `extensionFromFilename` coerced any unrecognised extension to `'jpg'` *before* the membership check
  ran, so its `BadRequestException` could never throw. An operator could upload `report.pdf` and get a
  `.jpg` row. `replace()` had no guard at all. Both now reject — verified live, both paths return
  ۴۰۰ with zero rows created.

## Decisions already made — do not relitigate

| decision | reason |
|---|---|
| **The backup gap is closed.** Card ۳۴ is done | `RESULT objects: PASS` at ۷۶٬۶۱۵/۷۶٬۶۱۵, newest dump byte-identical (**۱۰٬۹۶۴٬۱۳۹**) to source on forge, valid `PGDMP` magic |
| **۱٬۸۷۳ is correct; ۲٬۲۱۹ is not a target** | the strategy doc's ۲٬۲۱۹ was measured ۱۴۰۵/۰۶/۲۶. **۳۳۴** live barcodes have gained a first image since. Measured, not assumed |
| **The laptop's 24G dev MinIO volume stays** | Saeed's call, not a card's. Unchanged |
| Operator-created images are `verified: false`, `source: 'operator'` | human-picked from the open internet — exactly what the review queue exists for |
| The worklist counts products with **no image row at all**, restricted to live-on-WooCommerce | plain `NOT EXISTS` on barcode alone returns ۴۱٬۵۰۴; the `sync_statuses.status <> 'not_in_wc'` constraint makes it the real worklist |
| **Image size cap is ۱۲ MB on both intake paths** | card ۳۸. Sourced from `images.controller.ts`'s existing multer default, which is what card ۳۶ required not to regress. Both paths now share one number |
| **`.jpeg` is normalised to `jpg`, deliberately** | card ۳۸ follow-up. Keeps the upload path's whitelist *literally the same object* as the URL path's, instead of a superset only one path knows about. `EXT_TO_MIME`'s `jpeg:` key was removed as genuinely dead |
| Upload validation stays **filename-based, not `file.mimetype`** | a multipart mimetype is equally client-supplied, and the filename already determines the stored extension and S3 key — switching would move the trust problem, not remove it |
| `create()`'s duplicate guard is **left unscoped**, with the gap documented in code | card ۳۹. `create()` genuinely has no tenant: the DTO carries none, the controller extracts none, rows take Prisma's `'default'`. A wrong tenant on a write path is worse than an unscoped read. Fixing it needs `tenantId` on the DTO or an auth context |
| **No kalapix ledger row for `dashboard-shell`, `auth` or `settings`** | card ۳۵. The first two are already **in-core** (L4/L2) and `apps/kalapix` is a plain unforked consumer — the ledger's own rule gives an in-core module one row with `app:"core"`, so a kalapix row would be *wrong*, not merely redundant. `settings` does not exist in the app at all |
| `keep-daily=7` needs no action | first compressed two-disk nightly is **۲۹.۴۵ GiB**. ۷× ≈ ۲۰۶ GiB of ۵۹۵ GiB, ۵۲۴ GiB free |

## Is there anything left?

**No card-shaped work remains in this phase.** What is open is open on purpose:

- **Phase ۶ and ۷ acceptance tests are Saeed's** — a live fetch of ۵۰ barcodes is an irreversible
  third-party action, and phase ۶ needs a raw V07 image dataset nobody has located.
- **Card ۳۶ row ۸** (the operator-flow screenshot) is still deferred to an end-of-phase browser test.
  This is the one genuinely card-able leftover if anyone wants it.
- **The dump's table-data count is unproven, not failed.** `pg_restore` is not installed on pve1.
  Either install `postgresql-client` there or run `pg_restore --list` from forge over the LAN. Not
  urgent: size and magic both check out.
- The uncompressed **۵۴.۵ GiB** manual `vzdump` on `shakhsi-backup` duplicates coverage the nightly
  gives at half the size. **Deleting a backup is Saeed's call.**
- **`apps/kalapix` is a thin proxy over `kalapix-api` and is not a copy reference.** Now recorded in
  the ledger rows, not just in `AGENTS.md`.

## Traps — carried forward and added to

- 🔴 **Card ۳۴'s log lies about the dumps, and the lie looks like a failure.** It ends with
  `pg_restore --list on the COPY: 0 TABLE DATA entries (expect 23)`. **The dumps are fine** —
  `pg_restore` is not installed on pve1, so the check produced no output and was counted as zero.
  **Do not re-run the ۵۷-minute copy over this line.**
- 🔴 **`du -sh` and recursive `ls` on `/mnt/backup-ext` on pve1 hang** and burn a core. Read logs
  instead of measuring that directory.
- 🔴 **`atlas-kalapix-api-dev` has (at least) three distinct crash causes and none present as what
  they are.** Card ۳۷ documents the stale `.pnpm-workspace-state-v1.json` one, which presents as a
  `turbo run build` failure. **`KPX-M6` hit a different one:** a clean exit-1 loop that was simply
  `P1001: Can't reach database server at db:5432` — the whole dev infra had been stopped hours
  earlier and nothing auto-starts after a reboot. **Read `docker logs --tail 40` before theorising.**
- 🔴 **`kalapix-api`'s `depends_on` chain does not include `minio`, but the image `create()` path
  needs it.** It fails with `getaddrinfo EAI_AGAIN minio`, which does not look like a missing
  dependency. The per-app table in `AGENTS.md` says `kalapix-api → core, db, redis`, and that is true
  for booting but not for exercising the image flow. Start `minio` explicitly before any card that
  creates an image.
- 🔴 **`git add <path> && git commit` sweeps a live worker's staged index into your commit.** This
  happened to `KPX-M6` — a one-file ledger commit took five of card ۳۹'s files with it. Recovery is
  `git reset --soft HEAD~1`, `git reset -- <worker paths>`, recommit; nothing is lost if you are
  quick. **Prevention: `git commit -- <path>`**, the pathspec form, which ignores the index for every
  other path. Written up as a follow-up to ت۲ in `PITFALLS.md` (`ae22cd6f`).
- 🔴 **A card's `test:` block can be wrong in a way `preflight.sh` cannot see.** Card ۳۵ opened with
  `ledger.sh best kalapix`, which is a category error — `best` takes a **module** slug, so it prints
  «هیچ ردیفی ندارد» for any app name, forever. The card read that as proof kalapix had no rows (it had
  two) and made it acceptance criterion ۱, which no correct work could ever satisfy. **Two Opus
  workers died on it without writing a row.** Preflight passed both times, because it checks that
  paths exist, not that commands mean what the card thinks. Written up as a follow-up to ت۳۴
  (`ae22cd6f`). **Run a card's `test:` block, and reason about its `pass:` rows, before dispatching.**
- ⚠️ **`card-audit.sh` returned CLEAN on all three of this session's cards, and two of them had real
  defects.** This is ت۲۰ again and it is not a criticism of the tool — it checks structure, never
  meaning. Both defects came out of **reading the diff**: four copies of one function where the report
  claimed one, and a guard that could not fire. Budget for the diff read; the audit is not a substitute.
- ⚠️ **A worker's report can contradict its own tree without the worker lying.** Card ۳۹'s worker
  reported extracting a shared helper "rather than copying it four times"; four copies were on disk.
  It had genuinely shared it between two of the four files. Check the claim against the tree.
- ⚠️ **`ledger.sh best <x>` takes a MODULE, `show <app>` takes an app.** They print a nearly identical
  «no rows» message for the wrong argument type. This ate two sessions; do not let it eat a third.
- **`Scope: all 37 workspace projects` inside that container is not a clobbered workspace** — the
  container does not mount `./apps`. The host really is 49.
- **`sync_statuses` joins products via `storeProductId`, not `barcode`.**
- **The dev DB has exactly ۱ distinct `tenantId`**, so no test on this data can reveal a tenant-scoping
  bug. That is why card ۳۹'s part ۲ was documented rather than tested.
- ⚠️ **`git status --cached` is not a flag.** Exits non-zero and silently kills an `&&` chain. Use
  `git diff --cached --stat`.
- Postgres user on `forge` is `kalapix`, not `atlas`; `curl` is absent from the `kalapix-app` image
  (use `node -e`); the images route is `/api/v1/images`; `docker` on `forge` needs `sudo`; never judge
  origin health from `https://kalapics.ir/` over the internet (ArvanCloud serves cached success over a
  dead origin). Prefix remote commands with `LC_ALL=C`.

## Token caps

`KPX-M5` measured this and `KPX-M6` did not need it: three parallel workers all died on the same
account-level cap within minutes, and **resuming each with `SendMessage` worked immediately**, long
before the stated reset time. When a cap fires, **try resuming the same agent before believing the
reset clock**, run cards **sequentially** afterwards, and never spawn a replacement — a fresh spawn
re-pays the whole prompt that filled the cap.

`KPX-M6` ran all three cards sequentially and hit no cap at all. Both corrections were delivered by
`SendMessage` to the same agent, which kept its context and cost far less than a re-spawn would have.

## Tools and scripts

None created or changed. Two standing gaps, both outside this repo's reach or another session's file:

- 🔴 **`ledger.sh claim` still has no `--code` option.** It computes the next code itself, sees the
  live session title, and issues the one *after* the assigned code. **Two sessions in a row
  (`KPX-M5`, `KPX-M6`) have had to append their claim row by hand.** `scripts/ops/ledger.sh` was
  modified in another session's working tree throughout `KPX-M6`, so it was not this session's to fix.
- **`preflight.sh --port` reports a mapped port as a failure** even when the card is *using* an
  existing service rather than allocating a new one. Harmless once you know; it made card ۳۹ preflight
  report `PREFLIGHT FAIL` on an otherwise-clean check.

## Containers

`atlas-kalapix-dev` (the frontend) was stopped by `KPX-M6`. **`atlas-kalapix-api-dev` was
deliberately left running, against the standing "stop kalapix when you are done" instruction**, and
this is the one cleanup decision worth re-reading before you repeat it:

🔴 **`bazaar` calls `kalapix-api` at runtime.** `docker-compose.dev.yml` gives bazaar
`KALAPIX_API_BASE_URL: "http://kalapix-api:4020"` plus `depends_on: kalapix-api`. `bazaar` is the
always-on service `AGENTS.md` Rule 2 protects, so stopping `kalapix-api` while bazaar is up degrades
exactly what that rule exists to defend. The "kalapix is no longer always-on" decision of
۱۴۰۵/۰۷/۰۸ freed the **`kalapix` app**; it did not free the API that another live app consumes.
Stop `kalapix-api` only when `bazaar` is also down.

**`atlas-minio-dev` was also left running**: a card ۳۸ worker started it (the image `create()` path
needs S3) and `etebar`, `payroll` and `aatilis-panel` depend on it too. `core`, `db` and `redis` were
started by `KPX-M6` and left up for the same reason — `bazaar` needs them.
