# smart-org / landing — per-workspace showcase module (phase 1)

spec: `docs/smart-org/features/LANDING_SITES_BRIEF.md` · decisions: `docs/smart-org/features/LANDING_DECISIONS.md` (و۷، و۶) · plan: `docs/smart-org/PLAN.md`
status: **only** `docs/smart-org/ROADMAP.md`. Not here, not `PLAN.md`.
copy reference for this phase: `apps/vakil-yar` (layer L2, `ledger.sh best seo-public-pages`) + `vendor/metronic/metronic-tailwind-nextjs-landings/saas/` (upstream section shape). **`apps/onboarding-uzify` is NOT the reference** — see "copy reference" below.
parallel sessions: up to 5 (wave ۶). Commit prefix: `feat(smart-org):` unless a card says otherwise.
preflight: `PREFLIGHT PASS — 33 checks, 0 failures` over every `copy:` path and named export in this pack. `--app smart-org` additionally fails today because `apps/smart-org` does not exist — that is phase-0 card ۵'s job, **expected, not a card defect**.

> 🔴 **Not a new app, not a new tenancy layer.** Brief §۰ records Saeed rejecting both framings in turn. Tenants are `smart-org`'s own workspaces via `@atlas/workspace`; the word `tenant` is deliberately avoided (ت۲۶). If a card seems to need a fourth tenancy model, stop and re-read §۰.
>
> 🟢 **Two gates that are Saeed's decisions, not any card's:** (۱) moving the `aatilis.ir` root off WordPress, (۲) moving WordPress to `/blog`. The required shape is build it → show Saeed an openable URL → explicit yes. **No card in this pack flips either.** Card ۱۳ prepares both and stops. ⚠️ **Deletion of the legacy SEO pages is no longer behind that gate.** Asked directly on ۱۴۰۵/۰۷/۱۸, Saeed ruled that §۹'s 🟢 **already approves it** and that it needs no further approval step. `SMO-M2` had sequenced it behind the root-move gate on a relayed constraint; that reading is **reverted**. It is now **card ۱۵**, a phase-1 action, hard-gated on card ۱'s export succeeding and on that export being proven to contain page *bodies*. Every other 🟢 above is unchanged: no card still moves the root or WordPress.
>
> 🔴 **No fabricated corporate facts.** No invented customer names, numbers, dates or certifications in page content or sample data. A visible blank is correct; a plausible-looking fake is not. Repeated in the `must:` of every content-bearing card.

## Ownership / status

Every card's paths are exclusive. A path appears in exactly one row.

| # | paths (exclusive) | PLAN §۵ session | agent | wave | status | commit |
|---|---|---|---|---|---|---|
| [۱](./cards/01.md) | `docs/smart-org/landing/legacy-export/**` · `scripts/ops/export-aatilis-wp.sh` | — | `impl-build` | ۱ | 🔵 در جریان | |
| [۲](./cards/02.md) | ~~`packages/core/database/prisma/smart-org/schema.prisma` · `.../smart-org/migrations/**` · `apps/smart-org/prisma/schema.prisma`~~ **→ 🔁 مالکیت این سه مسیر در ۱۴۰۵/۰۷/۲۱ با تصمیم سعید به کارت ۸ ی `tasks/chat` منتقل شد** (نقل: «این خود app است و آن لندینگ؛ دو مسیر جدا») — این کارت بعداً روی schema ی **کامیت‌شده‌ی** کارت ۸ اضافه می‌کند، و آن را از صفر نمی‌سازد. ثبت‌کننده: `SMO-M5`. | A | `impl-build` | ۲ | 🔁 منتقل‌شده | |
| [۳](./cards/03.md) | `packages/core/database/prisma/smart-org/seed-showcase.ts` · the `db:seed:showcase:smart-org` line in `packages/core/database/package.json` | A | `impl-feature` | ۳ | ⬜ | |
| [۴](./cards/04.md) | `apps/smart-org/lib/public/**` | C | `impl-build` | ۴ | ⬜ | |
| [۵](./cards/05.md) | `apps/smart-org/lib/brand/**` · `apps/smart-org/components/brand/**` | C | `impl-metronic` | ۴ | ⬜ | |
| [۶](./cards/06.md) | `apps/smart-org/app/(showcase)/layout.tsx` · `(showcase)/page.tsx` · `(showcase)/services/**` · `(showcase)/portfolio/**` · `(showcase)/components/**` · `apps/smart-org/i18n/**` | C | `impl-metronic` | ۵ | ⬜ | |
| [۷](./cards/07.md) | `apps/smart-org/app/(showcase)/questionnaire/**` · `apps/smart-org/app/api/public/questionnaire/**` · `apps/smart-org/lib/public-guard/**` | C | `impl-build` | ۶ | ⬜ | |
| [۸](./cards/08.md) | `apps/smart-org/app/(showcase)/activity/**` · `apps/smart-org/app/api/public/activity/**` · `apps/smart-org/scripts/activity-snapshot.ts` | C | `impl-build` | ۶ | ⬜ | |
| [۹](./cards/09.md) | `apps/smart-org/app/dashboard/my-project/**` · `apps/smart-org/app/api/my-project/**` | C | `impl-feature` | ۶ | ⬜ | |
| [۱۰](./cards/10.md) | `apps/smart-org/app/dashboard/showcase/**` · `apps/smart-org/app/api/showcase/**` | C | `impl-feature` | ۶ | ⬜ | |
| [۱۱](./cards/11.md) | `apps/smart-org/app/sitemap.ts` · `apps/smart-org/app/robots.ts` · `apps/smart-org/lib/seo/**` | C | `impl-feature` | ۶ | ⬜ | |
| [۱۲](./cards/12.md) | `apps/smart-org/providers/chatwoot-provider.tsx` · `apps/smart-org/components/support/**` · `(showcase)/layout.tsx` (**transferred from card ۶**) | C | `impl-feature` | ۷ | ⬜ 🟡 | |
| [۱۳](./cards/13.md) | `docs/smart-org/landing/CUTOVER_PREP.md` | — | `impl-build` | ۷ | ⬜ | |
| [۱۵](./cards/15.md) | `scripts/ops/delete-aatilis-legacy-pages.sh` · `docs/smart-org/landing/legacy-deletion/**` | — | `impl-build` | ۲ | ⬜ | |

🟡 **Card ۱۲ is my recommendation to defer, not a scope cut.** Chatwoot appears in brief §۶ only in the "absorb, don't rewrite" table and in §۷.۲ constraint ۵ (logo must match tokens — `BRD-M6`'s). It is not named as a §۱–۶ deliverable. I kept it as a card rather than dropping it, because the drop decision is the manager's, not mine.

## Agent choice — one line each

| # | agent | why |
|---|---|---|
| ۱ | `impl-build` | live aaPanel/LiteSpeed host over SSH, and the only irreversible-adjacent step in the module |
| ۲ | `impl-build` | Prisma schema + migration; §۴ of the brief makes one column (`isPublic`) a disclosure boundary |
| ۳ | `impl-feature` | seed rows against a schema that is already decided |
| ۴ | `impl-build` | و۷'s four enforcement rules are a security surface; getting it wrong is tenant confusion |
| ۵ | `impl-metronic` | **not** "one component": §۷.۲ needs an eyes-on pass over `light`/`dark`/`navy` with a numeric contrast rule, and the token names are Metronic's. High volume of small judgements — the phase-16 lesson (`PROMPTS.md` §۲), not the size of one decision |
| ۶ | `impl-metronic` | copies pages from the vendored Metronic landing template. `IMPLEMENTATION_MANAGEMENT.md` §۳ is absolute: any "copy from Metronic" card, however mechanical it looks |
| ۷ | `impl-build` | unauthenticated DB write + advisory-lock counters under concurrency (`PLAN.md` §۴ trap ۵) |
| ۸ | `impl-build` | the 🔴 in brief §۴ lives here — a filter bug exposes one customer's work to a competitor |
| ۹ | `impl-feature` | conventional authed read page; pattern exists |
| ۱۰ | `impl-feature` | settings/CRUD panel; `bazaar` phase-15 module toggles are the precedent |
| ۱۱ | `impl-feature` | `apps/vakil-yar/app/sitemap.ts` is a working DB-driven precedent to follow faithfully |
| ۱۲ | `impl-feature` | provider copy + env keys; existing pattern |
| ۱۳ | `impl-build` | deployment runbook (`PROMPTS.md` §۱ maps runbooks to Sonnet 5 / high) |
| ۱۵ | `impl-build` | destructive, irreversible-adjacent work on a live production host behind a caching CDN. Same agent as card ۱ and for the same reason — and it reuses card ۱'s script, so the same class of worker that wrote it |

## Waves — what is parallel, and why the next one waits

| wave | cards | why it cannot start earlier |
|---|---|---|
| **۱** | ۱ | none. Touches no path any other card or phase-0 card owns, so it runs **now**, in parallel with phase-0. 🔵 **در جریان از ۱۴۰۵/۰۷/۱۸ (`SMO-M3`).** `SMO-M2` dispatched it ۱۴۰۵/۰۷/۱۸ and the worker was killed by an account rate limit (HTTP 429) before writing anything — **nothing on disk, no commit, no partial state.** Re-dispatch clean; do not look for work in progress |
| **۲** | ۲ | 🔴 **gated on phase-0 card ۳ (seed) committing** — not a path conflict but a shared-resource one: card ۳ is running `db:seed`/`prisma generate` right now, and a concurrent `db:push` + generate is exactly the collision phase-0 `PACK.md` line ۵۰ recorded (two installs at once corrupted a generated client). Only one card at a time may run `pnpm install` or Prisma CLI on the host |
| **۳** | ۳ | needs the `@prisma/smart-org-client` regenerated by card ۲ |
| **۴** | ۴ · ۵ | 🔴 **both need phase-0 card ۵ (app skeleton) committed** — `apps/smart-org/` does not exist today. Card ۴ also needs card ۲'s tables, card ۵ needs card ۲'s brand-values column |
| **۵** | ۶ | needs card ۴ (host resolver) and card ۵ (brand wrapper). Also creates the five i18n namespace stubs the next wave fills |
| **۶** | ۷ · ۸ · ۹ · ۱۰ · ۱۱ | all five need card ۶'s `(showcase)/layout.tsx` and its i18n namespace stubs to exist. Their own paths are disjoint, so they go out in one parallel turn |
| **۲** | ۱۵ | 🔴 **gated on card ۱ succeeding, not merely finishing.** Needs `urls.txt` at 239 lines, `ORIGIN-VERIFIED`, and the `wp export` proven to contain page bodies — the export is the only thing making the deletion reversible. If card ۱ ends in `BLOCKED.md`, card ۱۵ cannot start at all and the access problem goes to Saeed. Shares no path with any other card, so it is otherwise parallel to everything |
| **۷** | ۱۲ · ۱۳ | card ۱۲ takes ownership of `(showcase)/layout.tsx` from card ۶. Card ۱۳ documents a cutover that can only be described once ۶–۱۱ are real |

**Only one ownership transfer, and it has one owner at a time:** `apps/smart-org/app/(showcase)/layout.tsx` is created by card ۶ and transfers to card ۱۲ **after card ۶ commits**. Same pattern phase-0 `PACK.md` uses for `sidebar-header.tsx` (card ۵ → ۶). If card ۱۲ starts first: stop.

**i18n, split so nothing blocks.** Card ۶ creates five namespace files as stubs plus the single registration line; cards ۷–۱۰ then own and fill one each (`showcaseForm`, `showcaseActivity`, `myProject`, `showcaseAdmin`). Card ۶ keeps `showcase`. No card edits another's namespace file, and no card needs to wait on a registration.

## Consistency with `PLAN.md` §۵

This pack adds no session. Every card maps to an existing row:

- Cards ۲ · ۳ → **session A** (`packages/core/database/prisma/smart-org/**`).
- Cards ۴–۱۲ → **session C**, widened from `app/dashboard/<feature>/**` + `app/api/<feature>/**` to also cover `app/(showcase)/**`, `lib/public/**`, `lib/brand/**`, `lib/seo/**`, `lib/public-guard/**`, `components/brand/**`, `components/support/**`, `providers/**`, `i18n/**`, `scripts/**`, `app/sitemap.ts`, `app/robots.ts`. **C still does not own `apps/smart-org/package.json`** — every new dependency is requested from session B (phase-0 card ۵), per §۵.
- Cards ۱ · ۱۳ → no session; `docs/**` and `scripts/ops/**` only.
- **No card touches session B's files** (`docker-compose.dev.yml`, root `dev:smart-org`, `.claude/launch.json`), **D's** (`packages/core/**`), or **E's** (`apps/ai-print/**`, `services/ai-print-api/**`).

⚠️ **One gap in phase-0's own ownership that card ۲ fills:** `apps/smart-org/prisma/schema.prisma` (the secondary copy `AGENTS.md` requires kept in sync) is owned by **neither** phase-0 card ۲ (canonical only) nor phase-0 card ۵ (`apps/smart-org/**` *except* `prisma/**`). Card ۲ of this pack claims it.

## Not ours

- `apps/aatilis-panel/**` · `packages/core/database/prisma/aatilis/**` · `apps/onboarding-uzify/**` · `uzify.ir` · `panel.uzify.ir` — manager `AAT-M1`, running concurrently. **No card edits any of them**, and no card touches DNS or the `*.aatilis.ir` edge. The showcase gets the **root only**.
- `packages/core/brand/**` and every brand asset — manager `BRD-M6`. **Absent today.** Cards ۵ and ۶ define only what this module *consumes* (brief §۷.۱/§۷.۲) and carry a typed local stand-in that is replaced by the package's export when it ships.
- The `onboarding-uzify`/`aatilis-panel` consolidation — `AAT-M1`, `docs/aatilis-panel/CONSOLIDATION_BRIEF.md`.

## Copy reference — and why it is not `onboarding-uzify`

Root `AGENTS.md` presents `apps/onboarding-uzify` as this repo's reference for public SEO pages, and brief §۰ records that reading that presentation as a licence caused two rejected drafts. **Decision: it is not the copy source for this pack, not even structurally** — three measured reasons, not the §۰ history:

1. **The ledger ranks it last.** `./scripts/ops/ledger.sh best seo-public-pages` → `shaback` L2, `vakil-yar` L2, **`onboarding-uzify` L1**. It is the lowest-rated holder of the very slug it is advertised for.
2. **Measured content.** `apps/onboarding-uzify/app/` is five files (`layout.tsx`, `page.tsx`, `globals.css`, `robots.ts`, `sitemap.ts`) plus `api/health`. One static page, eight section components, `@atlas/ui` as its only workspace dependency. **No database, no per-entity resolution, no form submission, no auth** — which is all four of the things every card here needs.
3. **What it does have, better references also have.** Its `sitemap.ts`/`robots.ts` pair is the thing worth copying — and `apps/vakil-yar/app/sitemap.ts:1` says in its own first line that it *was* copied from it, then made DB-driven (`status: 'PUBLISHED'`, `dynamic = 'force-dynamic'`). The derived version is strictly closer to what we need.

→ So: **`vendor/metronic/metronic-tailwind-nextjs-landings/saas/`** for section shape (upstream, per the Metronic "copy, don't rewrite" rule), and **`apps/vakil-yar`** for the in-repo adaptation — public route group with a Server-Component layout that injects brand values as scoped CSS custom properties (`app/(landing)/layout.tsx:25-36`), a sessionless per-entity public page with a `PUBLISHED` gate and admin preview (`app/vakil/[slug]/page.tsx:37,55,57-72`), and DB-driven `sitemap.ts`/`robots.ts`. `apps/shaback/app/(landing)/contact-us/components/contact-form.tsx` is the public-form reference. ⚠️ `apps/shaback/app/(landing)/layout.tsx` is **not** — it is `'use client'` and coupled to Eitaa mini-app hooks.

**Where the ledger had no answer:** `./scripts/ops/ledger.sh show smart-org --json` returns `[]` — this app has no ledger rows at all, so every `copy:` here comes from the cross-app `best` result or from direct measurement, never from a smart-org row. And there is **no ledger slug** for the anonymized aggregate activity feed (card ۸) or for runtime per-workspace theming (card ۵); `ledger.sh best` was run for `seo-public-pages`, `orgs-tenancy`, `dashboard-shell`, `settings`, `file-upload`, `i18n`, `support-chat`, `reports-export`, `onboarding-wizard`, `users-permissions`, `error-pages`, `wordpress-hosting`, `notifications`, `observability` and `api-keys`, and those two have no holder — both cards say so in their own `copy:` field.
