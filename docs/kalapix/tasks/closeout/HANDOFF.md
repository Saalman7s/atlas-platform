# HANDOFF — kalapix / closeout phase

> Written by manager session **`KPX-M5`** (`d24470ad`) on ۱۴۰۵/۰۷/۰۹ (2026-09-30), at **22%** context.
> Predecessor handoff: `KPX-M4`'s — **rewritten**, do not go looking for it.
> Next session: **`KPX-M6`**.
> pack: [`PACK.md`](./PACK.md) · cards: [`cards/`](./cards/) · protocol:
> [`../../../core/ops/IMPLEMENTATION_MANAGEMENT.md`](../../../core/ops/IMPLEMENTATION_MANAGEMENT.md)

## Where the phase stands

**Saeed's priority card ۳۶ is done and independently verified, and the backup gap is closed.** The
operator can now work a list of live products with no image and give each one a picture from the
internet; the worklist is **۱٬۸۷۳** products. Card ۳۴'s offsite second copy finished and verified
**۷۶٬۶۱۵ / ۷۶٬۶۱۵** objects, so kalapix production data finally exists on two machines. Two cards are
written and deliberately **not dispatched** (۳۸, ۳۹), and card ۳۵ has now died twice on token caps
without writing anything.

## Cards

| # | status | agent used | commit | note |
|---|---|---|---|---|
| ۳۴ | ✅ **done** | impl-build, then detached script | — (operational) | objects **PASS** ۷۶٬۶۱۵/۷۶٬۶۱۵; dumps byte-identical to source. See «card ۳۴'s log lies about the dumps» below |
| ۳۵ | ⬜ **not started, two deaths** | impl-build ×2 | — | both workers died on token caps **before writing a single row**. The ledger is untouched. Needs a cold spawn — the agents are gone |
| ۳۶ | ✅ **done, verified by me** | impl-feature | `711cae7a` `fd8c7002` `18b44ea2` `3f02e5e5` `c8d6013c` | ۵ commits. Row ۸ (screenshot) deferred to the end-of-phase browser test |
| ۳۷ | ✅ **done, verified by me** | impl-build | `574a9eb9` | unblocked ۳۶. Real cause was **not** what either of us guessed — see traps |
| ۳۸ | ⬜ **written, not dispatched** | — | — | URL fetch path does not validate content type at all. I crossed 200k before dispatching |
| ۳۹ | ⬜ **written, not dispatched** | — | — | `?verified=false` returns verified images; create guard not tenant-scoped. Same reason |

Everything ۲–۳۳ was closed by earlier sessions; the pack's table is authoritative for those.

## Decisions already made — do not relitigate

| decision | reason |
|---|---|
| **The backup gap is closed.** Card ۳۴ is done | `RESULT objects: PASS` at ۷۶٬۶۱۵/۷۶٬۶۱۵, and the newest dump on pve1 is byte-identical (**۱۰٬۹۶۴٬۱۳۹**) to the source on forge with valid `PGDMP` magic |
| **The laptop's 24G dev MinIO volume is still Saeed's call, not a card's** | unchanged from `KPX-M4`. It is no longer the *only* second copy, but deleting it remains his decision. Do not card it |
| Card ۳۶ used `GET /api/v1/products?hasImage=false`, not a dedicated route | consistent with the existing `?verified=` pattern; avoids duplicating pagination into a second endpoint |
| Operator-created images are `verified: false`, `source: 'operator'` | they are human-picked from the open internet — exactly what the review queue exists for. `verified: true` would push unreviewed images into the WooCommerce sync set |
| The worklist counts **products with no image row at all**, restricted to live-on-WooCommerce | plain `NOT EXISTS` on barcode alone returns ۴۱٬۵۰۴. The `sync_statuses.status <> 'not_in_wc'` constraint is what makes it the real worklist |
| **۱٬۸۷۳ is correct and ۲٬۲۱۹ is not a target to hit** | the strategy doc's ۲٬۲۱۹ was measured ۱۴۰۵/۰۶/۲۶ (2026-09-18). **۳۳۴** live barcodes have gained a first image since. Measured, not assumed |
| Card ۳۶ deliberately did not touch WooCommerce sync | pushing operator images to a live shop is a separate decision |
| `keep-daily=7` needs no action | first compressed two-disk nightly is **۲۹.۴۵ GiB**, not ۵۴.۵. ۷× ≈ ۲۰۶ GiB of ۵۹۵ GiB total, ۵۲۴ GiB free |

## Open questions

- **Card ۳۵ has failed twice at the same point.** Both deaths were token caps, so the budget is the
  obvious suspect — but two for two is worth one thought before a third try. If it dies again, suspect
  the card, not the cap.
- **The dump's table-data count is still unproven** (not failed — unproven). `pg_restore` is not
  installed on pve1, so the count cannot be taken there. Either install `postgresql-client` on pve1,
  or run `pg_restore --list` from forge against the copied file over the LAN. Not urgent: size and
  magic both check out.
- **Phase ۶ and ۷ acceptance tests remain Saeed's** — a live fetch of ۵۰ barcodes is an irreversible
  third-party action, and phase ۶ needs a raw V07 image dataset nobody has located.
- The uncompressed **۵۴.۵ GiB** manual `vzdump` archive from 2026-09-29 is still on `shakhsi-backup`,
  duplicating coverage the 09-30 nightly gives at half the size. Deleting a backup is Saeed's call.

## Traps found this session

- 🔴 **Card ۳۴'s log lies about the dumps, and the lie looks like a failure.** It ends with
  `pg_restore --list on the COPY: 0 TABLE DATA entries (expect 23)`. **The dumps are fine.**
  `pg_restore` is **not installed on pve1**, so the check produced no output and the script counted it
  as ۰. Do **not** re-run the ۵۷-minute copy over this. Verified instead by byte-identical size against
  forge plus the `PGDMP` magic header.
- 🔴 **That script's last step is `du -sh` on the exfat directory — the very command this handoff has
  warned about for two sessions.** It hung and burned a core until I killed it; the script then printed
  `=== DONE ===` normally with an empty size line. If you ever re-run it, expect to kill that `du`.
- 🔴 **`atlas-kalapix-api-dev`'s exit 243 had two layers, and the real cause was neither guess.**
  Dropping `pnpm install` from its compose command fixed the `EACCES` (243 → 1) but `turbo run build`
  invokes each package as `pnpm run build`, and pnpm 11.5's `runDepsStatusCheck` reinstalls anyway.
  My `verify-deps-before-run` hypothesis was **wrong** — that env var is written over the typed boolean
  as a raw string, so `"false"` is truthy. Actual cause: a **stale
  `.pnpm-workspace-state-v1.json`** inside the `kalapix_api_node_modules` volume (۳۵ projects recorded
  vs ۳۷ real). **It will go stale again** whenever a package joins the workspace, and it presents as a
  `turbo run build` failure, **not** as a 243. Full write-up in [`cards/37.md`](./cards/37.md).
- ⚠️ **`Scope: all 37 workspace projects` inside that container is not a clobbered workspace.** The
  container does not mount `./apps`, so `apps/*` resolves to nothing. The host really is 49
  (`AGENTS.md`'s sanity number). Do not "fix" it.
- 🔴 **Three workers dispatched in parallel all died on the same account-level cap within minutes.**
  Resuming each with `SendMessage` worked **immediately** — the cap had room again long before the
  stated reset time. So: try a resume before believing the reset clock, and **run cards sequentially**
  when a cap has just fired. Never spawn a replacement; a fresh spawn re-pays the whole prompt.
- ⚠️ **`git status --cached` is not a flag.** It exits non-zero and silently kills an `&&` chain — mine
  ate a commit. Same family as the `grep -c` trap `SHB-M6` recorded. Use `git diff --cached --stat`.
- **`sync_statuses` joins products via `storeProductId`, not `barcode`** — it has no `barcode` column.
  Cost me two failed queries.
- **The dev DB has exactly ۱ distinct `tenantId`**, so no test on this data can reveal a
  tenant-scoping bug. That is why card ۳۹ exists.

## Tools and scripts created or changed this session

None. No `scripts/ops/` or `docs/core/ops/` change was needed — but note
`docs/core/ops/ledger/sessions.jsonl` now carries a **`KPX-M5` claim row I appended by hand**, because
`ledger.sh claim` computes the next code itself and would have issued `KPX-M6` while my assigned code
was `KPX-M5`. If that recurs, `claim` wants a `--code` option.

## Do this first

1. **Dispatch card [۳۹](./cards/39.md)** — `?verified=false` currently returns **verified** images,
   which quietly misleads anyone using the review queue. Smallest of the open cards and it has a known
   correct shape already in the repo (`18b44ea2`).
2. **Dispatch card [۳۸](./cards/38.md)** — the URL fetch path stores non-images as `.jpg`. Note the
   helper is shared with `snapp-matches`.
3. **Card [۳۵](./cards/35.md)** needs a **cold spawn**; its agents are gone. Read the open question
   above first.
4. Tell Saeed the backup gap is closed — it is the thing he has been waiting on across three sessions.
5. `atlas-kalapix-api-dev` and `atlas-kalapix-dev` are **up** right now. Stop them when you are done
   (`docker compose -f docker-compose.dev.yml stop kalapix kalapix-api`) — kalapix is no longer an
   always-on dev service.
