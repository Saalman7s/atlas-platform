# HANDOFF — shaback / phase A1

> Written by manager session `SHB-M6` on 1405/07/09 (2026-09-30), at **23%** context (232k of 1M).
> Predecessor handoff: none — first manager session of this phase. The phase it depends on closed at [`tasks/A0/HANDOFF.md`](../A0/HANDOFF.md).

## Where the phase stands

The task pack exists and **five of eight cards are done, committed, and independently re-verified** — not merely reported. `apps/shaback` now holds the baseline tree with A0's dead code removed, its `package.json`/configs aligned to the monorepo, its `@/*` imports rewritten to single-path, a health route, and a `shaback` service in `docker-compose.dev.yml` plus root scripts and a launch config.

What is **not** done is the part that proves any of it works: the app has **never been typechecked, never been built, and never been started**. Cards 5 (i18n), 7 (typecheck + build green) and 8 (live verification) remain, and card 7 is where the unknown cost of this phase sits — nobody has yet seen what the move to `zod 4.3.6` breaks.

One prerequisite outside this repo was done by the manager, not a card, and is measured and closed (see Decisions).

## Cards

| # | status | agent used | commit | note |
|---|---|---|---|---|
| 1 | ✅ done | `impl-build` | `45d0defe` | 1994 files, 105 `page.tsx`. Re-verified: 1993 paths in commit, 0 outside ownership |
| 2 | ✅ done | `impl-build` | `84262b5f`+`79040982` | 160 files + 33 deps gone, 4 unlisted added. Tree → 1834 files, `components/ui` → 39 |
| 3 | ✅ done | `impl-build` | `c55a4f85`+`7e238f01` | Configs from mizban, versions from etebar. Root `allowBuilds` +2 lines, 0 deletions |
| 4 | ✅ done | `impl-chore` | `122fb3de`+`9078ecfe` | 90 files rewritten, 0 residual aliases, 0 double-rewrites. Health route identical to etebar's |
| 6 | ✅ done | `impl-build` | `18ab0335` | 9 env vars, no `env_file`. Ran in parallel with card 4 — disjoint paths |
| 5 | ⬜ not started | — | | i18n provider. Dispatch next |
| 7 | ⬜ not started | — | | typecheck + build green. The expensive one |
| 8 | ⬜ not started | `impl-verify` | | live browser acceptance. **Send the separate turn-budget message** — see Traps |

Nothing is in flight. No agent holds any card. `git status` is clean of this phase's work; every modified/untracked path in it belongs to other sessions (kalapix, scraper, zohal, vakil-yar, ledger locks).

## Decisions already made — do not relitigate

- **The four §۰ questions are answered** (Saeed, 1405/07/09), recorded in `PACK.md`: Sentry **stays as-is**; the `ar/de/es/ch` stub languages **stay in phase A** (ROADMAP H3 keeps the delete decision); the **entire** dead-code list is deleted (160 files + 33 deps) and the 4 unlisted deps added; `NEXT_PUBLIC_API_URL` is `http://localhost:8000`.
- **Backend CORS for `:3015` is fixed, measured, and closed.** `FRONTEND_URL` in `/home/saeed/projects/shaback/.env` line 115 went from `https://nightly.shaback.ir` to `http://localhost:3015`, on Saeed's explicit choice, and the container was recreated. Measured: both `http://localhost:3015` and `https://nightly.shaback.ir` now return `access-control-allow-origin`. **The manager did this itself, not as a card** — permission that arrives via "Saeed said so in chat" cannot be delegated to a subagent (protocol §۱). The old value sits in a comment above that line. Do not redo, do not re-measure.
- **`docker restart` does not reload env** — it binds at container *create*. Use `docker compose up -d --force-recreate --no-deps backend`. This cost one wasted cycle.
- **The workspace has 49 projects, not 27 or 28.** Measured: 10 `apps` + 24 `packages/core` + 7 `packages/aatilis` + 4 `packages/ai-print` + 3 `services` + root. The stale `27` in `AGENTS.md` §Sanity check was corrected in `3bfb8231` — it was not merely wrong, it disarmed the clobber guard (a real collapse to ~30 would have read as fine).
- **`next-auth` lives in `devDependencies`**, at `4.24.13`. Its only consumer is `types/next-auth.d.ts`, a type-only augmentation; shaback has no NextAuth (D1, D10). Both the dep and the `.d.ts` are vestigial — deleting them is **H2**, not phase A.
- **`NEXT_PUBLIC_STORAGE_URL` is deliberately unset.** It is absent from the source `.env`, from `.env.example`, and from the running `shaback_web` container. Unset is the baseline behaviour; inventing `http://localhost:9500` would be a behaviour change in a phase that forbids one.
- **The compose block deliberately has no `env_file`.** See Traps — this is a finding, not an omission.
- **Two env vars the card called "empty in dev" are not empty** in the running source container (`NEXT_PUBLIC_CHATWOOT_WEBSITE_TOKEN`, `NEXT_PUBLIC_GOFTINO_KEY`). They are declared empty in the committed compose file on purpose: that file is git-tracked. Real values belong in a gitignored env file.
- **Phase A1 is nearly serial by design.** Almost every card owns `apps/shaback/**`, and overlapping paths mean cards are really one card (protocol §۳). Card 6 was the only genuinely parallel one. Do not try to parallelise 5 and 7.

## Open questions

- **How much does `zod 4` break?** Unknown until card 7 runs. The card already says: fix spelling, never logic, and report every error that needed a logic decision. That report is the real input to A3–A6.
- **Does `RECONCILE.md` §۵-۲ (the i18next 25/26 instance split) actually close?** Card 3 unified the version and card 5 unifies the provider; card 5's pass condition 2 is what answers it. **A2 is blocked until it does.**
- **Are `extra_hosts` and the `vendor` volume needed by shaback?** Kept from the mizban template, never verified. Cheap to test once the app runs.

## Traps found this session

- 🔴 **The baseline tree carries its own `pnpm-workspace.yaml` and `.npmrc`, and the phase doc's delete list omits both.** A nested `pnpm-workspace.yaml` under `apps/` makes a second workspace root and collapses the whole workspace; the nested `.npmrc` points at `host.docker.internal:8081`, which does not resolve on the host, so every host `pnpm` run breaks. Found by running card 1's `test:` block **before** dispatching it. Its `allowBuilds` content still mattered — `@sentry/cli` and `core-js` had to be merged into the root file or pnpm ≥11 fails the install outright with `ERR_PNPM_IGNORED_BUILDS`.
- 🔴 **`env_file: .env.development` injects the file whole.** Copying it from the `mizban` block would have given `shaback` 8 other apps' `*_DATABASE_URL`s plus `AAPANEL_API_KEY`, `SSH_PRIVATE_KEY`, `NEXTAUTH_SECRET`, `MINIO_SECRET`, `POSTGRES_PASSWORD` and `AIPP_API_TOKEN`. Verified: **8 services in `docker-compose.dev.yml` use `env_file` today**, so all of them receive all of it. `.env.development` is gitignored and untracked, so this is **not a git leak** — it is blast radius. **Platform-wide, outside A1's domain, handed to Saeed rather than fixed.** Whoever picks it up: the fix is per-service `env_file` or explicit `environment:` blocks, and it touches 8 services.
- **A manager audit command can truncate itself the same way a card can.** `git show … | grep -cv '^apps/shaback/'` returned `0` matches, so `grep` exited 1 and the `&&` chain silently stopped mid-audit. Same family as `PITFALLS.md` ت۳۴, just on the manager's side of the fence — `wc -l` instead of `grep -c` when zero is the expected answer.
- **The `/impl-handoff` skill mis-parsed a free-text argument** as `app=A1, phase=—`. Pass it the app and phase as the first two tokens, or state the inference explicitly as this handoff does.

## Tools and scripts created or changed this session

None. No new script was needed; `ledger.sh claim`, `session-report.sh --self` and plain `git` covered it. One cross-cutting doc was corrected: `AGENTS.md` §Sanity check (`3bfb8231`).

## Do this first

1. **Dispatch card 5** (`docs/shaback/tasks/A1/cards/05.md`, `impl-build`, wave 5). It owns only `apps/shaback/providers/i18n-provider.tsx` and `apps/shaback/i18n/**`. The card's own framing matters: shaback's i18n is the **ledger's L3 leader** for that module, so only the init *mechanism* comes from etebar — the resources, the `detection` block and the guard are shaback's and stay.
2. **Then card 7** (typecheck + build). Tell it in the dispatch prompt to commit incrementally and to stop at roughly 25 turns on typecheck, commit what is green, and report the rest. This is the card most likely to exceed its budget.
3. **Then card 8** (`impl-verify`). Immediately after the `Agent` call, send a **separate short message** with a per-row turn budget, cheapest row first — "~15 turns, then write `⛔`, commit, move on". Measured on A0: the separate message alone got 2 of 5 rows in 110 turns; with per-row budgets, 3 of 3 in 82.
4. **Close the phase**: set the A1 row in `docs/shaback/ROADMAP.md` to ✅ with its commit range, then run `/impl-retro`. Two ledger gaps to record there: `app-skeleton` and `docker-compose` both returns  `unknown` from `ledger.sh best`.
5. **Tell Saeed two things that are his, not a card's**: the `env_file` blast radius above, and that `nightly.shaback.ir` still proxies to `10.0.0.2:3000` — the *old* frontend — so Eitaa/mini-app testing will keep showing the old app until that aapanel row points at `:3015`. That is a cloud-server change outside this repo.
