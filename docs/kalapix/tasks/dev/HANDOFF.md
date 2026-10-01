# HANDOFF — kalapix / «توسعه» phase

> Written by manager session **`KPX-M7`** on ۱۴۰۵/۰۷/۱۰ (2026-10-01), from live state.
> Predecessor: [`../closeout/HANDOFF.md`](../closeout/HANDOFF.md) — still accurate for the closeout
> phase; its «Traps» section is still worth reading and is **not** repeated here.
> cards: [`cards/`](./cards/) · protocol:
> [`../../../core/ops/IMPLEMENTATION_MANAGEMENT.md`](../../../core/ops/IMPLEMENTATION_MANAGEMENT.md)

## Where the phase stands

**Both of Saeed's assigned tasks are complete and production is current.** Six cards, ۴۰–۴۵, all closed
and all verified by the manager against live state rather than accepted on the worker's report.

| # | status | agent | commit | note |
|---|---|---|---|---|
| ۴۰ | ✅ done | impl-chore | `9915a992` | two fixes that were live on `forge` but **never committed** |
| ۴۱ | ✅ done | impl-build | — (operational) | the eight undeployed commits, now on production |
| ۴۲ | ✅ done | impl-feature | `a55b48e1` | role gate — operators upload, only `ADMIN` approves |
| ۴۳ | ✅ done | impl-feature | `2aeed1f0` | user-management screen + `DEV_LOGINS.md` |
| ۴۴ | ✅ done | impl-chore | `097658d2` `38a8d2dc` `8f7a8cc9` | four doc corrections; **two correction rounds needed** |
| ۴۵ | ✅ done | impl-build | — (operational) | deployed ۴۲ + ۴۳ |

## Production state on `forge`, measured after card ۴۵

| | |
|---|---|
| `kalapix:latest` | `c2e7f2cfd02a` (2026-10-01 02:14 UTC) — rollback `:pre-card45` = `349a3ffce38f` |
| `kalapix-api:latest` | `4364a9d84fe7` (2026-09-30 22:01 UTC) — rollback `:pre-card41` = `0d7834ebc268` |
| `kalapix-worker` | untouched, still the 2026-09-27 image `5e22badf07f2` |
| data | ۴۱٬۵۰۴ products · ۵۷٬۱۵۸ images · **۱ user** (the `ADMIN`) |
| migrations | current at `20260918022246_add_source_domains` |
| health | `{"status":"ok","app":"kalapix"}` from `127.0.0.1:3000` on forge |

Verified live after the deploys: `verified=false` → API ۲۲۵۹ / SQL ۲۲۵۹; `verified=true` → API ۵۱٬۳۹۵ /
SQL ۵۱٬۳۹۵; worklist (`products?hasImage=false`) → **۱٬۸۷۵**. `bazaar-app`, `bazaar-postgres`,
`kalapix-worker`, `kalapix-postgres`, `kalapix-redis`, `kalapix-minio` never restarted across either
deploy. `.env.production` intact at 7250 bytes throughout.

## 🟡 The one thing waiting on Saeed

**Saeed creates the two operator accounts himself**, at `https://kalapics.ir/users`, typing his own
passwords. That is deliberate and is the whole reason card ۴۳ built a screen instead of a seed script:
no production password passes through an agent, a transcript, a commit, or a file. **Production still
has exactly ۱ user.** Do not create accounts for him; do not "helpfully" seed one.

## Decisions Saeed made this session — do not relitigate

| decision | reason |
|---|---|
| **Gate the roles before creating the accounts** | `role` appeared nowhere in `apps/kalapix` except type declarations — zero `ADMIN`/`OPERATOR` literals — so the two accounts he asked for would have been functionally identical. Fixed by card ۴۲ first |
| **Accept that `services/kalapix-api` has no auth guard**, record the measurement | the API publishes **no host port at all** on forge (`4020/tcp`, docker-network-only) — stronger than ONPREM.md's claimed `127.0.0.1:4020`. The only public surface is the Next app behind deny-by-default NextAuth. Recorded in the `file-upload` ledger row, whose layer stays **L1** |
| **A screen, not a CLI script, for user creation** | his explicit preference — other apps already had the code. etebar's module was the copy source: ۲۵۰ lines, no tenancy coupling, all UI from `@atlas/ui` |
| `images/:id/replace` is **ADMIN-only** | an operator could otherwise swap the binary under an already-`verified=true` image, leaving badge and content disagreeing. Operators do not need it — it lives in the review dialog, not the upload flow |
| The `OPERATOR` mutation allowlist is **exactly two paths** | `POST /api/kalapix/images` and `POST /api/kalapix/images/fetch-url`. Everything else mutating is ADMIN by default, so a new approve endpoint is closed without anyone remembering card ۴۲ |

## 🔴 Open item worth a card — an admin can lock themselves out

`apps/kalapix/app/api/users/[id]/route.ts` guards `DELETE` against deleting your own account, but
**`PATCH` lets an `ADMIN` change their own `role` or `isActive`.** With one admin and one operator
planned, a self-demotion leaves no admin and no route back through the UI.

**Recoverable, which is why it was not a blocker:** `services/kalapix-api/scripts/seed-admin.ts` is
idempotent and upserts the role back to `ADMIN`. The fix is small — mirror the delete guard onto `PATCH`.
Raised with Saeed; he has not yet said whether he wants it.

## Traps this session added

- 🔴 **The app image nests Next's output under the workspace path.** The marker is
  `apps/kalapix/.next/server/app/<route>`, **with** the `apps/kalapix/` prefix — the container's workdir
  is `/app` but the app lives at `/app/apps/kalapix/`. Card ۴۱ shipped with the un-prefixed path in its
  `pass:` table, which exists in **no** state and so returned «No such file or directory» both before and
  after the deploy. **This is ت۳۴ again in a new costume: a marker path proves nothing unless it was
  validated against a state where it is known to be present.** The API's `dist/...` marker was validated
  that way and was correct; the app's was not. Written up in cards ۴۱ and ۴۵.
- 🔴 **`bcryptjs` was already in the production app image** via `@atlas/auth`'s dependency, hoisted into
  `/app/node_modules`. So «does the module resolve» passes whether or not the app declares it, and card
  ۴۳'s original justification («production will break») was wrong. **Declaring it is still correct** — a
  transitive hoist is one `@atlas/auth` change away from vanishing with no warning from `turbo prune` —
  but an acceptance check must look at the **declaration**, not the module's presence.
- 🔴 **Two load-bearing fixes were live on `forge` and absent from git**, found by hashing the server's
  tree against `main`: a `Suspense` boundary in `apps/kalapix/app/candidates/page.tsx` (without it the
  app build **fails** under Next 16) and a lazy `playwright` import in `packages/core/scraper/src/browser.ts`
  (without it `kalapix-api` **will not boot**, because `playwright` is a peerDependency the API does not
  have). Both committed by card ۴۰. **Before any future kalapix deploy, hash the server's tree against
  `main` rather than assuming git is ahead** — it was not, in two places.
- ⚠️ **`impl-build` workers wedge on their own uptime monitors.** Both deploy cards finished their real
  work and then spent minutes re-reporting «waiting for the monitor», burning ~۱۰۰k tokens each. The
  manager verified the remaining rows directly and stopped them with `TaskStop`. **For an operational
  card, prefer verifying the tail of the `pass:` table yourself over waiting on a worker's monitor.**
- ⚠️ **A doc-correction worker will copy a stale number from elsewhere in the same file.** Card ۴۴ wrote
  `/` as «۹۵٪ full, ۸ گیگ free» and `/data` as «۲۳۰ گیگ free» — lifted from an older section — against
  measured 63%/18G and 115G. Fixing only the table left the document contradicting itself; a second round
  was needed for the other section. **Grep the whole file for the old value after correcting it.**
- **SSH to `forge` needs `sudo ip link set dev cloud-server mtu 1280`** (nested WireGuard; not
  persistent; ICMP filtered so `ping` proves nothing). Short note in ONPREM.md; full diagnosis belongs to
  `aatilis_ops`.

## Tools and scripts

- `scripts/deploy/deploy-kalapix-onprem.sh` now carries a warning header; **it is still unusable for
  `forge`** and fixing it is an unmade decision. The working procedure is `cards/41.md`.
- 🔴 **`ledger.sh claim` still has no `--code` option** — three sessions running have appended their
  claim row by hand. Still not this repo's to fix (`scripts/ops/ledger.sh` was modified in another
  session's working tree throughout `KPX-M7` as well).
- `preflight.sh` passed on all six cards. **It did not catch either of the two card defects**, because
  both were semantic: a path that exists nowhere, and a justification that was factually wrong. It checks
  that paths exist, not that they mean anything.

## Containers left running

Unchanged from `KPX-M6`'s state and for the same reasons: `atlas-kalapix-api-dev`, `atlas-minio-dev`,
`core`, `db`, `redis` are up because **`bazaar` consumes `kalapix-api` at runtime** and bazaar is the
always-on service Rule ۲ protects. `atlas-kalapix-dev` (the frontend) was started by card ۴۲/۴۳ for
browser testing — it is safe to stop. `nexus` was started for card ۴۳'s `pnpm install`.

Dev now has **two** kalapix users (an `ADMIN` and `operator@kalapix.dev`), recorded in
[`../../DEV_LOGINS.md`](../../DEV_LOGINS.md). Card ۴۲ reset the dev admin's password to test the role
boundary; that is noted in that file too.

## What is left for the next session

Thin, and mostly not card-shaped — **ask Saeed for priorities rather than inventing a backlog.**

1. **The self-lockout `PATCH` guard** above — the one concrete, ready-to-write card.
2. **Card ۳۶ row ۸** — the deferred operator-flow browser screenshot. Now genuinely doable: the flow is
   on production and there are accounts to log in with.
3. **The `create()` tenant-scope gap**, documented in code in `images.service.ts`. Needs `tenantId` on the
   DTO or an auth context. Still invisible on single-tenant data.
4. **Phase ۶ and ۷ acceptance tests remain Saeed's** — phase ۷ needs a live fetch of ۵۰ barcodes (an
   irreversible third-party action) and phase ۶ needs a raw V07 dataset nobody has located. Unchanged.
5. **UI-level hiding of approve controls for operators** — deliberately out of scope in card ۴۲, which
   returns a clear Persian `403` instead. Card ۴۲'s report lists the five pages that would show one
   (`/candidates`, `/images`, `/snapp-matches`, `/sites`, `/dashboard`). Only worth doing if the 403s
   actually annoy the operators.
