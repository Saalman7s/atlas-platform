# bazaar / CRM demo shell — customers surface with illustrative data

> ⚠️ **This is a DEMO SHELL, not ROADMAP phase ۸ (customers/CRM).** Phase ۸ stays "undefined":
> it needs a privacy decision that has not been taken. Nothing here creates customer storage.
> Decided by Saeed 1405/07/21 (polished shell, sample data); deadline set by technician ۰۴ on
> 1405/07/23: **usable by 1405/07/28 (2026-10-20)**, top priority. Manager: `BZR-M16`.

spec: none — this pack is the spec. Phase-8 placeholder: `docs/bazaar/ROADMAP.md` row ۸.
copy reference: vendored Metronic (`vendor/metronic/metronic-tailwind-react-demos/app/(protected)/…`),
rules in `docs/core/AGENT_TEMPLATE.md`. Existing surface: `apps/bazaar/app/(protected)/customers/page.tsx`
(a `ComingSoon` overlay over `./components/customers-table`).
parallel sessions: phase 17 step 5 runs in the same worktree on `apps/bazaar/lib/**`,
`apps/bazaar/app/api/**` and `packages/core/database/**` — none overlap this pack.
Commit prefix: `feat(bazaar):`. Plain `git commit`; stage owned paths by name only.

## Hard limits — every card

- **No Prisma schema change, no migration, no API route, no DB read or write.** All data comes
  from one typed sample-data module, `customers/demo-data.ts`.
- **No real people.** Invented names, invented phone numbers in the `0912 000 xxxx` style.
  **No national ID (کد ملی), no OCR, no ID-card or card images**, not even as placeholder fields.
- The sample-data module's first lines say, in Persian, that it is illustrative and that real
  customer data waits for phase ۸'s privacy decision.
- On screen: one small `Badge` «داده‌ی نمایشی» in the page header of each page — honest to the
  viewer, and a single exported constant (`DEMO_MODE`) in `demo-data.ts` to hide it.
- Data reaches components only through hooks in `customers/hooks/` that return the sample data
  (shaped like a React Query result), so phase ۸ can later swap the hook body for a `fetch`
  without touching a component.
- Money in tomans, formatted the way the rest of bazaar formats it; dates Jalali via `@atlas/persian-date`.

| # | paths | agent | wave | status | commit |
|---|---|---|---|---|---|
| [۰۱](./cards/01.md) | `apps/bazaar/app/(protected)/customers/page.tsx` · `customers/components/**` · `customers/hooks/**` · `customers/demo-data.ts` · `customers/types.ts` · `apps/bazaar/config/menu.ts` (the `/customers` line only) | `impl-metronic` | ۱ | ✅ | `a8f9ec53` + `8fadb306` — 25 customers / 181 invoices, all aggregates derived (seeded PRNG), invariants checked; real `useQuery` with `initialData`; 200 on `/customers` |
| [۰۲](./cards/02.md) | `apps/bazaar/app/(protected)/customers/[id]/**` | `impl-metronic` | ۲ | ✅ (CRM-M1 audit clean) | `619c0e68` + `12c5087a` + `85c76e98` — page + 3 tabs, running-balance statement, 6 vitest invariants over all 25 customers; unknown id → in-page EmptyState (bazaar has no `notFound()` convention) |
| [۰۳](./cards/03.md) | — (verification only) | `impl-verify` | ۳ | ✅ PASS (real login with seeded bazaar admin, port 4101) | — list search/filter, list→detail balance match (cu-03 202,250,000), 3 tabs, statement end = header, unknown id → EmptyState, RTL + dark, 0 console errors; only the 2 pre-existing phase-17 tsc errors |

Card ۰۲ reads (never edits) card ۰۱'s `demo-data.ts`, `types.ts` and hooks; if it needs another
field it adds a hook or a derived helper **inside `[id]/`** and reports it.
⚠️ `apps/bazaar/config/menu.ts` is also owned by phase-17 card ۰۹ (wave 4). Card ۰۱ touches only
the `/customers` line, and runs before ۰۹ is dispatched — no concurrent overlap.

## Findings from card ۰۱ (BZR-M16, 1405/07/23) — every later card must know these

- 🔴 **`vendor/metronic/` does not exist on this station** (`.gitignore:107`; absent from every clone here). The Metronic copy references above are unreachable. Copy from bazaar's own Metronic descendants instead and keep their `// Source:` lines — card ۰۱ used `suppliers/components/supplier-list.tsx`, `reports/components/kpi-cards.tsx`, `suppliers/page.tsx`.
- Card ۰۱ ships shared pieces under `customers/components/`: `labels.tsx` (labels + Badge-variant maps), `balance-badge.tsx`, `demo-data-badge.tsx` (renders `null` when `DEMO_MODE` is false). Card ۰۲ imports them; it does not restate them.
- ⚠️ The cards' acceptance greps match on **comments too** (the path itself contains `customers`). A comment saying "no national ID here" fails the test. Phrase such comments without the forbidden words.
- Demo dates are relative to *Tehran midnight today*, so the data never looks stale and SSR/hydration agree.

## Persistent demo service — BLOCKED (1405/07/25)

Setup done: dedicated detached worktree `/home/tech01/demo/crm-demo` (branch `bazaar/crm-demo`,
`4d1e04e1`), `pnpm install --frozen-lockfile` clean (lockfile reverted after install touched it),
`pnpm --filter @atlas/database db:generate:bazaar` clean. `atlas-postgres-dev`/`atlas-redis-dev`/
`atlas-minio-dev` are `unless-stopped` and rootless `docker.service` (user) is `enabled`; linger for
`tech01` is `Linger=yes` — no gap there.

**`pnpm --filter @atlas/bazaar... build` fails**, not with the known pre-existing tsc errors this
pack already names, but one step earlier — Turbopack bundling itself fails:
`Module not found: Can't resolve '@/lib/periods/collect-period-inputs'` in
`apps/bazaar/app/api/reports/period/route.ts:16`. The file does not exist in this worktree; it
exists only on another branch (`7a4dcb9f`, phase-17 step 5). `next.config.ts` has no
`typescript.ignoreBuildErrors`, and this is a module-resolution failure that flag would not cover
anyway. Per this card's own instruction, no app-code fix was attempted. Systemd unit / env file
were not created — no build artifact to run. Unblocks once phase-17 step 5 lands
`lib/periods/collect-period-inputs.ts` on this branch; re-run from the `pnpm --filter
@atlas/bazaar... build` step in `/home/tech01/demo/crm-demo`.

## Persistent demo service — LIVE (1405/07/25, update)

Unblocked per coordinator decision: the deployment checkout `/home/tech01/demo/crm-demo` carries
a **local cherry-pick of `7a4dcb9f`** (phase-17 step 5) on top of `bazaar/crm-demo`'s `4d1e04e1` —
detached HEAD, never pushed, no branch, not part of any shared history. Build then succeeded.

- Paths: worktree `/home/tech01/demo/crm-demo`, app `apps/bazaar`; env file
  `~/.config/atlas-dev/crm-demo.env` (chmod 600, `BAZAAR_DATABASE_URL`/`DATABASE_URL`,
  `NEXTAUTH_URL=http://192.168.2.11:4101`, `NEXTAUTH_SECRET`, `AUTH_TRUST_HOST=true`).
- Unit: `~/.config/systemd/user/crm-demo.service` — `next start -p 4101 -H 0.0.0.0`,
  `Restart=always`, enabled under linger (`loginctl show-user tech01 -p Linger` = yes).
- Restart: `systemctl --user restart crm-demo`. Logs: `journalctl --user -u crm-demo -f`.
- Update to a newer branch commit: in `/home/tech01/demo/crm-demo`,
  `git cherry-pick --abort` is not needed if clean; `git reset --hard <new-sha-on-branch>` then
  re-apply `git cherry-pick 7a4dcb9f` if that commit still isn't on the branch, re-run
  `pnpm install --frozen-lockfile` (revert `pnpm-lock.yaml` if touched),
  `pnpm --filter @atlas/database db:generate:bazaar`, `pnpm --filter @atlas/bazaar... build`,
  `systemctl --user restart crm-demo`.
