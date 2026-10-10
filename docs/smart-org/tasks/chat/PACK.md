# smart-org / chat — in-app chat + metered model gateway (`SMO-M4`)

spec: `docs/smart-org/features/CHAT_GATEWAY_PLAN.md` (approved, four Saeed decisions چ‌ت۱–چ‌ت۴ at the top) · gateway contract: `docs/smart-org/notes/data-model-extraction.md` §۸-۴ (lines 1686–1746) · plan: `docs/smart-org/PLAN.md` (§۴ traps, §۵ ownership)
status: **only this file's ownership table**, and the phase row in `docs/smart-org/ROADMAP.md`. Not in `PLAN.md`, not in card bodies.
copy reference for this phase: `services/ai-print-api` (the gateway lives there — `TenantAuthGuard`, `PricingService`, `ExchangeRateService`, `PrismaService` all verified present) · `apps/vakil-yar/app/dashboard/chat/` + `vendor/metronic/metronic-tailwind-react-demos/app/components/partials/topbar/chat-sheet.tsx` for the UI.
parallel sessions: up to 2 (waves ۳ and ۸). Commit prefix: `feat(ai-print):` for gateway cards, `feat(smart-org):` for app cards, unless a card says otherwise.
preflight: `PREFLIGHT PASS — 42 checks, 0 failures` over every `copy:` path, named export and the new port in this pack. `--app smart-org` is **not** passed: `apps/smart-org/` is untracked work-in-progress (phase-0 card ۵), which is a phase-0 state, not a pack defect.

> 🟢 **چ‌ت۱ — phase-0 cards ۱۰ and ۱۳ are ADOPTED by this pack, not referenced.** One gateway, one owner. Card ۱۰ (`POST /v1/generate` with metering, Rial cap, idempotency) becomes cards ۳+۴ here; its four contract rules and its acceptance test are carried in full. Card ۱۳ (`AI_PRINT_DATABASE_URL` → the abandoned `ai_print_db`) becomes card ۱. **Mark both ⬜→ 🔁 "moved to `tasks/chat`" in `docs/smart-org/tasks/phase-0/PACK.md` — manager's job, not a card's.**
>
> 🟢 **چ‌ت۴ — the gateway is provider-agnostic, and route 2 is NOT a direct key.** Route 2 is a future orchestration layer whose "manager" model Saeed picks later, with Ollamas attached. **That layer is out of scope for this pack.** Every card here talks to an `AiHubAdapter` interface; cards ۱۱ and ۱۲ (Anthropic, Ollama adapters) are 🟡 **pending route-2 brief** and are deliberately not in the first waves. Every acceptance test in waves ۱–۷ runs against a deterministic **fake/echo adapter** so no test needs the internet or an API key.
>
> 🔴 **Route 1 is Saeed-only, and that is enforced in gateway CODE, not in a data row.** `AI_HUB_OWNER_SUBJECT` (env) is compared against the request's `subjectRef`; a grant row for `CLAUDE_CODE_OWNER` naming anyone else resolves to `403`. This is a subscription-licence constraint, not a commercial setting, so no admin UI may ever hand it to another person (plan §۱, layer ۱ of three).
>
> ⚠️ **Trap ۸ (`PLAN.md` §۴ — `Document` may not carry `workspaceId`) does NOT apply to the chat tables, and that is deliberate.** `ChatConversation` **does** carry `workspaceId` and `ownerUserId`: a conversation is app state, not an n-party stewarded document, and its visibility is not derived from a party set. Said explicitly here so no reviewer "fixes" card ۸ into the document model (`CHAT_GATEWAY_PLAN.md` §۲ says the same).

**House rules repeated in every dispatch prompt:**

1. **Never `git add -A` / `git add .`** — explicit paths, and `git status` before every commit. The repo root has untracked folders belonging to other sessions right now (`apps/smart-org/`, `docs/hokmrani/`, `apps/ai-print/types/`, `scripts/dev/check-surfaces.sh`).
2. **Work on `main`, no branches.** Shared checkout — a feature branch swallows other apps' commits.
3. **Only one card at a time may run `pnpm install` or any Prisma CLI on the host.** `pnpm --filter <pkg> …` triggers an auto-install by itself; use `node_modules/.bin/prisma --config …` directly when another card is live, and run `pgrep -af 'pnpm install'` first. Phase-0 wave ۱/۲ corrupted a generated client exactly this way.
4. **Start the `nexus` container before any host `pnpm` run** — `docker start nexus`. The repo `.npmrc` points at `http://localhost:8081/repository/npm/`, nexus is deliberately not in `docker-compose.dev.yml`, and nothing auto-starts after a reboot, so a host `pnpm` run stalls with no useful error.

## Ownership / status

Every card's paths are exclusive. A path appears in exactly one row, except the transfer chain noted below.

| # | paths (exclusive) | PLAN §۵ session | agent | wave | status | commit |
|---|---|---|---|---|---|---|
| [۱](./cards/01.md) | `.env.development` (**only** the `AI_PRINT_DATABASE_URL` line) · `docs/core/DATABASE_MIGRATIONS.md` (one warning paragraph) | — | `impl-chore` | ۱ | ✅ | `c45e5059` ⚠️ |
| [۲](./cards/02.md) | `packages/core/database/prisma/ai-print/**` · `services/ai-print-api/prisma/schema.prisma` | E | `impl-build` | ۲ | ⬜ | |
| [۳](./cards/03.md) | `services/ai-print-api/src/metering/**` · `src/aihub/routing/**` · `src/aihub/aihub.module.ts` · `src/app.module.ts` | E⁺ | `impl-build` | ۳ | ⬜ | |
| [۴](./cards/04.md) | `services/ai-print-api/src/aihub/adapters/contract.ts` · `src/aihub/adapters/fake/**` · `src/aihub/generate/**` | E⁺ | `impl-build` | ۴ | ⬜ | |
| [۵](./cards/05.md) | `services/ai-print-api/src/aihub/chat/**` | E⁺ | `impl-build` | ۵ | ⬜ | |
| [۶](./cards/06.md) | `services/claude-runner/**` | — | `impl-build` | ۳ | ⬜ | |
| [۷](./cards/07.md) | `services/ai-print-api/src/aihub/adapters/claude-runner/**` · `docs/smart-org/features/claude-runner/**` | E⁺ | `impl-build` | ۶ | ⬜ | |
| [۸](./cards/08.md) | `packages/core/database/prisma/smart-org/schema.prisma` (**transferred from landing card ۲**) · `.../smart-org/migrations/**` · `apps/smart-org/prisma/schema.prisma` | A | `impl-build` | ۵ | 🔴 BLOCKED | |
| [۹](./cards/09.md) | `apps/smart-org/app/api/chat/**` · `apps/smart-org/lib/ai/**` | C | `impl-build` | ۶ | 🔴 BLOCKED | |
| [۱۰](./cards/10.md) | `apps/smart-org/app/dashboard/chat/**` | C | `impl-metronic` | ۷ | 🔴 BLOCKED | |
| [۱۱](./cards/11.md) | `services/ai-print-api/src/aihub/adapters/anthropic/**` | E⁺ | `impl-build` | ۸ | ⬜ 🟡 | |
| [۱۲](./cards/12.md) | `services/ai-print-api/src/aihub/adapters/ollama/**` | E⁺ | `impl-feature` | ۸ | ⬜ 🟡 | |
| [۱۳](./cards/13.md) | `docs/core/ops/AGENT_FARM.md` (**only** §۶ bullet ۱, lines 157–162) | — | `impl-chore` | any | ✅ | `c45e5059` ⚠️ |

**One transfer chain, one owner at a time.** `services/ai-print-api/src/aihub/aihub.module.ts` is the single integration point: card ۳ creates it and registers it in `app.module.ts` once; then **۳ → ۴ → ۵ → ۷ → ۱۱ → ۱۲**, each taking ownership only after the previous card commits. Every link is in a different wave, so no two owners are ever live. Each adapter ships its own Nest module contributing to the `AI_HUB_ADAPTERS` multi-provider token — **no card edits another card's adapter file, and nothing but this chain touches `app.module.ts`.** If a card finds `aihub.module.ts` already importing a module it was told to add: stop, the previous card is unfinished.

> ⚠️ **`c45e5059` یک کامیت آلوده است (۱۴۰۵/۰۷/۱۸).** کارت ۱ و ۱۳ هم‌زمان کار کردند و کارگر ۱۳ بی `git status` کامیت کرد: کار هر دو کارت درست در آن است، **به‌علاوهٔ** سه فایلِ staged شدهٔ `SMO-M3` (`tasks/landing/PACK.md`، `cards/13.md`، `cards/15.md`) زیر پیام این pack. revert نشد — revert کار `SMO-M3` را از گیت بیرون می‌برد (PLAN.md تلهٔ ۱۱). محتوای آن سه فایل مال `SMO-M3` است و دست‌نخورده. **درس:** دو کارت chore را در یک نوبت موازی نفرست مگر هر دو پیش از کامیت `git diff --cached --stat` را چک کنند.

## Agent choice — one line each

| # | agent | why |
|---|---|---|
| ۱ | `impl-chore` | two-line edit, fully specified; `omitClaudeMd` is safe because the card carries the two commands it needs |
| ۲ | `impl-build` | Prisma schema + migration against a DB that holds live `Tenant` rows; `AiRouteGrant`'s unique key is the whole 403 mechanism |
| ۳ | `impl-build` | atomic counter under concurrency (`PLAN.md` §۴ trap ۵ — "max + 1" bit three times in bazaar) plus an authorization rule where a bug hands Saeed's subscription to a customer |
| ۴ | `impl-build` | the four sales-contract guarantees of phase-0 card ۱۰ live here; idempotency and quota enforcement are provable or they are not |
| ۵ | `impl-build` | SSE lifecycle + exactly-one `UsageRecord` per stream including the aborted case; genuinely concurrent, not CRUD |
| ۶ | `impl-build` | a new service that spawns a process with a 246 MB bundled binary, enforces concurrency ۱ and a shared secret. Infrastructure, and getting it wrong is expensive to unwind |
| ۷ | `impl-build` | `--resume` session continuity across two HTTP calls, and the owner-only rule's second layer |
| ۸ | `impl-build` | Prisma schema + migration on a file whose ownership is being transferred mid-phase |
| ۹ | `impl-build` | an SSE passthrough plus the چ‌ت۲ read rule — a filter bug here shows one person's conversation to another |
| ۱۰ | `impl-metronic` | copies from the vendored Metronic theme. `IMPLEMENTATION_MANAGEMENT.md` §۳ is absolute on this, **and** Metronic has no full-page chat: the only upstream is a sheet, so every placement is a judgement — the phase-16 lesson (`PROMPTS.md` §۲), not the size of one decision |
| ۱۱ | `impl-build` | streaming provider SDK, token accounting and cache-token pricing; the numbers end up on an invoice |
| ۱۲ | `impl-feature` | by then the adapter contract and a second implementation both exist; this is following a pattern |
| ۱۳ | `impl-chore` | three-line correction in one doc paragraph |

## Waves — what is parallel, and why the next one waits

| wave | cards | why it cannot start earlier |
|---|---|---|
| **۱** | ۱ · ۱۳ | none. Card ۱ is 🔴 **first**: until it lands, every documented `db:migrate:ai-print` silently migrates the abandoned `ai_print_db` (5 migrations) instead of the real `aip_db` (9). Card ۱۳ shares no path with anything |
| **۲** | ۲ | needs card ۱, or card ۲'s own migration lands in the wrong database. The dev **container** is unaffected (`docker-compose.dev.yml:226` sets `AI_PRINT_DATABASE_URL` to `aip_db` inline) — the broken value only bites host-run Prisma, which is exactly how card ۲ runs |
| **۳** | ۳ · ۶ | card ۳ needs card ۲'s `AiRouteGrant` / `UsageRecord.route` columns and the regenerated `@prisma/ai-print-client`. Card ۶ needs nothing from this repo at all — its paths are disjoint from every other card, so it goes out in the same turn |
| **۴** | ۴ | needs card ۳'s `MeteringService` and `RouteResolverService`, and takes `aihub.module.ts` from it |
| **۵** | ۵ · ۸ | card ۵ needs card ۴'s adapter contract and its `stream()` method. Card ۸ is 🔴 gated on landing card ۲ (below) and shares no path with card ۵ |
| **۶** | ۷ · ۹ | card ۷ needs card ۶'s running runner **and** card ۴'s contract. Card ۹ needs card ۵'s `/v1/chat` to exist and card ۸'s tables. Disjoint paths, one parallel turn |
| **۷** | ۱۰ | needs card ۹'s routes to stream against; a UI card whose backend is absent burns its budget proving nothing |
| **۸** | ۱۱ · ۱۲ | 🟡 **both blocked on Saeed's route-2 brief** (چ‌ت۴) and on open question ۵ (which account's key, and how `api.anthropic.com` egress works from the gateway host) / question ۶ (an Ollama host). Not a scope cut — see below |

🟡 **Why ۱۱ and ۱۲ are cards and not TODOs.** چ‌ت۴ settled that route 2 is an orchestration layer, not a raw key, and that its design needs a separate brief. The adapters are still real work with a known contract, so they stay as cards with their paths reserved — but dispatching either before the brief would hard-code a shape the brief may reject. The drop/keep decision is the manager's, not mine.

🔴 **Three blocks that are not mine to clear, and what clearing them looks like:**

1. **`apps/smart-org/` skeleton** — phase-0 card ۵, 🔵 in progress under `SMO-M3`, untracked on disk today (verified: `app/dashboard/` holds only `overview/`, `app/api/` only `auth/` and `health/`). Cards ۹ and ۱۰ cannot start until it is **committed**.
2. **`packages/core/database/prisma/smart-org/schema.prisma`** — exclusively owned by **landing card ۲ (⬜)**. Card ۸ needs (a) that card's commit, and (b) an **explicit ownership transfer from `SMO-M3`**. Not "when it looks done" — a message, answered. Until then card ۸ stays 🔴 even if its wave arrives.
3. **`apps/smart-org/package.json`** — phase-0 card ۵'s, per `PLAN.md` §۵ session C. Cards ۹ and ۱۰ **request** dependencies, never edit it. Verified against the current file: `@atlas/ui`, `@atlas/workspace`, `@atlas/persian-date`, `@tanstack/react-query`, `next-auth`, `sonner`, `react-i18next` are all already declared, so the expected request list is **empty** — if a card needs one anyway, that is a message to session B, not an edit.

**i18n: these cards own no i18n file.** `apps/smart-org/i18n/**` belongs to landing card ۶, and today the app has only `i18n/messages/{fa,en}.json` with no namespace split. Card ۱۰ therefore keeps its Persian strings in a module under its own path and reports it; folding them into a `chat` namespace is a follow-up once landing card ۶ lands. Two cards writing one `fa.json` is the collision this avoids.

## Consistency with `PLAN.md` §۵

- Cards ۳ · ۴ · ۵ · ۷ · ۱۱ · ۱۲ → **session E⁺**. §۵ lists only `apps/ai-print/**` and `packages/core/database/prisma/ai-print/**` for E; phase-0 card ۱۰ already recorded why the gateway must live in `services/ai-print-api` instead (all of `TenantAuthGuard`, `PricingService`, `ExchangeRateService`, `PrismaService` are there, and `apps/ai-print` is only the Next panel). **This pack inherits that deviation and does not widen it further. Recording it in `PLAN.md` §۵ is the manager's job.**
- Card ۲ → session E. Card ۸ → session A. Cards ۹ · ۱۰ → session C.
- Card ۶ adds a **new service directory** and no session owns it; it touches nothing else. **It does not add a compose service** — `docker-compose.dev.yml` is session B's and route 1 is dev-LXC-only by design.
- **No card touches** `docker-compose.dev.yml`, root `package.json`, `.claude/launch.json` (session B), `packages/core/**` other than the two Prisma schema dirs, or any path in `docs/smart-org/tasks/landing/PACK.md`.

## Not ours

- Every path in the landing pack (`SMO-M3`, concurrent): `apps/smart-org/lib/public/**`, `lib/brand/**`, `lib/seo/**`, `lib/public-guard/**`, `components/brand/**`, `app/(showcase)/**`, `app/api/public/**`, `app/api/my-project/**`, `app/api/showcase/**`, `app/dashboard/my-project/**`, `app/dashboard/showcase/**`, `app/sitemap.ts`, `app/robots.ts`, `i18n/**`, `providers/chatwoot-provider.tsx`, `components/support/**`, `scripts/ops/export-aatilis-wp.sh`, `docs/smart-org/landing/**`. **Checked row by row against that table: this pack takes none of them.**
- **Deploying the route-1 runner to the office server** — session «مدیر — سرور دفتر». Card ۶ ends at "runs locally on this LXC, with a written handoff"; card ۷ writes the handoff. **No card here configures a systemd unit, a firewall rule, or WireGuard.**
- **The route-2 orchestration layer itself** (چ‌ت۴) — needs Saeed's brief and is not phase 1 of this module.
- `~/.claude` credentials, the second account config (`~/.config/Claude-redman`), and the agent-farm quota — operational, and `AGENT_FARM.md`'s business except for card ۱۳'s one stale paragraph.

## Open questions I could not resolve from the repo

| # | question | where it blocks |
|---|---|---|
| ۵ | which account's Anthropic key, and how `api.anthropic.com` egress works from the gateway host (on this LXC, Anthropic names come from a proxy) — or whether the existing `gapgpt` path is used instead | card ۱۱ only. Waves ۱–۷ are unblocked because every test uses the fake adapter — **this is the main reason the fake adapter exists** |
| ۶ | an Ollama host for testing (`ai-node1` on `pve1` is customer infrastructure and was down ۱۴۰۵/۰۶/۳۱) | card ۱۲ only |
| ۳ | route 1's tool allow-list, `cwd` and `--permission-mode` | card ۶ ships a **config-driven** allow-list with a deliberately minimal default and no hard-coded policy, so this is answerable later without a rewrite |
| ۷ | per-user caps as well as per-workspace | not built. `AiQuota` stays per-tenant (= per-workspace) as Saeed said; `UsageRecord.subjectRef` makes the per-user **report** possible without a migration |
