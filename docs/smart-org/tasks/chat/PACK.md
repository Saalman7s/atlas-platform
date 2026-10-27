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
> 🟢 **Superseded for Saeed's OWN organisation (aatilis) during the pilot — Saeed, ۱۴۰۵/۰۷/۲۳, the canonical answer, «بار بیستم»: section «Decisions recorded by SMO-M11» below. Do not ask him this again.** Staff of his own org may use the station pool; the owner-only rule stays for **other** tenants (atlas ai, ex ai-print), where stations, tokens and dollar-billed APIs are sold.
>
> ⚠️ **Trap ۸ (`PLAN.md` §۴ — `Document` may not carry `workspaceId`) does NOT apply to the chat tables, and that is deliberate.** `ChatConversation` **does** carry `workspaceId` and `ownerUserId`: a conversation is app state, not an n-party stewarded document, and its visibility is not derived from a party set. Said explicitly here so no reviewer "fixes" card ۸ into the document model (`CHAT_GATEWAY_PLAN.md` §۲ says the same).

**House rules repeated in every dispatch prompt:**

1. **Never `git add -A` / `git add .`** — explicit paths, and `git status` before every commit. The repo root has untracked folders belonging to other sessions right now (`apps/smart-org/`, `docs/hokmrani/`, `apps/ai-print/types/`, `scripts/dev/check-surfaces.sh`).
2. **Work on `main`, no branches.** Shared checkout — a feature branch swallows other apps' commits.
3. **Only one card at a time may run `pnpm install` or any Prisma CLI on the host.** `pnpm --filter <pkg> …` triggers an auto-install by itself; use `node_modules/.bin/prisma --config …` directly when another card is live, and run `pgrep -af 'pnpm install'` first. Phase-0 wave ۱/۲ corrupted a generated client exactly this way.
4. 🟢 **Corrected ۱۴۰۵/۰۷/۲۱ by `SMO-M6`: host `pnpm` works. The previous version of this rule ("the `nexus` container does not exist, so every host `pnpm` fails") was wrong and is withdrawn.** `SMO-M5` measured truly that `docker start nexus` fails **on dev** and inferred falsely that the mirror is therefore down. Measured instead — by `CORE-M13` (relayed by `PMO-M1`) and independently by me: nexus runs on **LXC 102 (infra)**, and on dev `socat` forwards `localhost:8081/5000/5001` to `192.168.2.10`. `curl http://localhost:8081/repository/npm/is-odd` → **200**; `pnpm add is-odd` with this repo's `.npmrc` → **0.9 s**. The repo path is **`npm`**, not `npm-group` (404). ⇒ **No card in this pack is blocked on a registry, and nothing here waits on ops.** `pnpm --filter …` is allowed again. Calling the binary directly (`packages/core/database/node_modules/.bin/prisma … --config …`) is still **preferred** because it skips pnpm's auto-install and so cannot collide with another live card — rule ۳ above is the real constraint, not the registry. If a host `pnpm` run does fail, send the exact error, repo path and user to «مدیر — سرور دفتر / فاز ۰ (ادامه ۹)»; do not switch registries (root `AGENTS.md` explains why).

## Ownership / status

Every card's paths are exclusive. A path appears in exactly one row, except the transfer chain noted below.

| # | paths (exclusive) | PLAN §۵ session | agent | wave | status | commit |
|---|---|---|---|---|---|---|
| [۱](./cards/01.md) | `.env.development` (**only** the `AI_PRINT_DATABASE_URL` line) · `docs/core/DATABASE_MIGRATIONS.md` (one warning paragraph) | — | `impl-chore` | ۱ | ✅ | `c45e5059` ⚠️ |
| [۲](./cards/02.md) | `packages/core/database/prisma/ai-print/**` · `services/ai-print-api/prisma/schema.prisma` | E | `impl-build` | ۲ | ✅ | `f0faf7eb` |
| [۳](./cards/03.md) | `services/ai-print-api/src/metering/**` · `src/aihub/routing/**` · `src/aihub/aihub.module.ts` · `src/app.module.ts` | E⁺ | `impl-build` | ۳ | ✅ | `6c1dd6a4` |
| [۴](./cards/04.md) | `services/ai-print-api/src/aihub/adapters/contract.ts` · `src/aihub/adapters/fake/**` · `src/aihub/generate/**` | E⁺ | `impl-build` | ۴ | ✅ | `487fbba8` + `412e43df` |
| [۵](./cards/05.md) | `services/ai-print-api/src/aihub/chat/**` · `src/aihub/aihub.module.ts` (from ۴) · `src/aihub/adapters/fake/**` (**SMO-M8: only an additive env-gated stream delay**, for the disconnect/lock-hold tests) | E⁺ | `impl-build` | ۵ | ✅ | `1d0ca5f7` |
| [۶](./cards/06.md) | `services/claude-runner/**` | — | `impl-build` | ۳ | ✅ | `563a3121` |
| [۷](./cards/07.md) | `services/ai-print-api/src/aihub/adapters/claude-runner/**` · `docs/smart-org/features/claude-runner/**` | E⁺ | `impl-build` | ۶ | ✅ (+ manager transfers: `contract.ts`, `chat/**`, app `messages/route.ts`+`lib/ai/sse.ts`, `.env.example` — additive) | `edb2b851` + `56cb5b7d` |
| [۸](./cards/08.md) | `packages/core/database/prisma/smart-org/schema.prisma` (**transferred from landing card ۲**) · `.../smart-org/migrations/**` · `apps/smart-org/prisma/schema.prisma` | A | `impl-build` | ۵ | ✅ | `8fb62441` |
| [۹](./cards/09.md) | `apps/smart-org/app/api/chat/**` · `apps/smart-org/lib/ai/**` | C | `impl-build` | ۶ | ✅ | `5266d319` |
| [۱۰](./cards/10.md) | `apps/smart-org/app/dashboard/chat/**` · `config/menu.ts` (one entry, **SMO-M9 transfer**) · `app/dashboard/page.tsx` (new, **SMO-M9 transfer**) | C | `impl-metronic` | ۷ | ✅ | `800ff3a9` + `f059df25` |
| [۱۱](./cards/11.md) | `services/ai-print-api/src/aihub/adapters/anthropic/**` | E⁺ | `impl-build` | ۸ | ⬜ 🟡 | |
| [۱۲](./cards/12.md) | `services/ai-print-api/src/aihub/adapters/ollama/**` · `aihub.module.ts` (from ۷) · `generate/generate-response.util.ts` (OLLAMA default model line only) · `services/ai-print-api/.env.example` (additive) | E⁺ | `impl-build` (**SMO-M11**: qwen3 thinking + measured timeouts are judgement, not pattern) | ۱۱ | ✅ verified | `0ad4c71f` |
| [۱۳](./cards/13.md) | `docs/core/ops/AGENT_FARM.md` (**only** §۶ bullet ۱, lines 157–162) | — | `impl-chore` | any | ✅ | `c45e5059` ⚠️ |
| [۱۴](./cards/14.md) | `services/claude-runner/**` (card ۶ committed; ownership returns to this card) | — | `impl-build` | A | ✅ | `3f41489e` |
| [۱۵](./cards/15.md) | `apps/smart-org/**` **except** `i18n/**` · `pnpm-lock.yaml` (ownership inherited from phase-0 card ۵ by decision ۲) | C | `impl-build` | **after ۸** | ✅ | `a03e6fcb` |
| [۱۶](./cards/16.md) | root `package.json` (**only** the added `dev:smart-org` line) · `apps/smart-org/.env.example` (**new**) · `packages/core/database/prisma/smart-org/seed.ts` (**conditional**, one import line at most) | B (one-line exception) | `impl-feature` | ۴ | ✅ | `fab258e5` + `b68568b5` |
| [۱۸](./cards/18.md) | `services/claude-runner/**` · `services/ai-print-api/src/aihub/adapters/claude-runner/**` · `generate/owner-route-lock.service.ts` (+check) · model pass-through lines in `aihub/chat/**`+`generate/**` · `services/ai-print-api/.env.example` · `apps/smart-org/app/api/chat/**` · `apps/smart-org/lib/ai/**` · `apps/smart-org/.env.example` · `docs/smart-org/features/claude-runner/**` (all additive; cards ۶/۷/۹/۱۴/۱۶ closed) | E⁺ + C | `impl-build` | ۷ (parallel with ۱۰) | ✅ | `f3beb2b0` + `9b369040` + `7a453aef` + `0a5da036` |
| [۲۱](./cards/21.md) | runner + claude-runner adapter + app chat API/strings (third station `zeynali`, typed quota error) | E⁺ + C | `impl-build` | ۹ | ✅ | `72ff5f04` + `d4f64239` + `6f5dff71` ⚠️ |
| [۲۲](./cards/22.md) | `app/dashboard/layout.tsx` · `components/layouts/**` · `overview/**` · `config/menu.ts` | C | `impl-metronic` | ۹ | ✅ | `4fa97f72` + `48ce2055` |
| [۲۳](./cards/23.md) | `app/dashboard/users/**` · `app/api/users/**` | C | `impl-feature` | ۹ | ✅ | `5e2ba8d7` |
| [۲۴](./cards/24.md) | `lib/auth.ts` (memberships query only) | C | `impl-chore` | ۱۰ | ✅ | `aa2f4190` |
| [۲۵](./cards/25.md) | `app/dashboard/chat/markdown.tsx` | C | `impl-chore` | ۱۰ | ✅ | `b766e6d8` |
| [۲۶](./cards/26.md) | `apps/smart-org/app/api/chat/**` · `lib/ai/**` · `app/dashboard/chat/**` · `apps/smart-org/.env.example` (additive) · dev `AiRouteGrant` row for the smart-org tenant | C | `impl-build` | ۱۱ (parallel with ۱۲) | ✅ verified | `b245d8ef` |
| [۲۶b](./cards/26b.md) | `aihub/chat/chat.{dto,service}.ts` · `aihub/generate/generate.{dto,service}.ts` (+specs) | E⁺ | `impl-build` (card ۱۲'s worker, continued) | ۱۱ | ✅ verified | `2f8fb2b3` |
| [۲۹](./cards/29.md) | schema smart-org (**two new models only**) + migrations · `lib/console/auth/**` · `lib/console/audit.ts` · `lib/sms-config.ts` · `api/console/unlock|nonce/**` · `dashboard/console/_security/**` | A+C | `impl-build` | ۱۱ | ✅ verified (۹ ردیف؛ دوشاخگی زنجیره زیر هم‌زمانی را verify یافت ⇒ `seq`، ۲۰ موازی سالم) | `80d49f63` + `cf24e5ce` + `42d217d9` |
| [۲۷](./cards/27.md) | `services/session-console/**` | — | `impl-build` | ۱۱ | ✅ verified (۷/۷ زنده؛ مسیر پیام ~۳٫۱s، PTY لازم نیست) | `586d5230` + `be0c669b` |
| [۳۳](./cards/33.md) | `aihub/routing/route-resolver.service.ts` · `routing/__checks__/**` · `metering/metering.service.ts` (owner check only) · `ai-print-api/.env.example` | E⁺ | `impl-build` | ۱۱ | ✅ verified (۴ چک ۳۶/۳۶؛ HTTP زنده را کارگر نشان داد) | `83fafa4c` |
| [۳۵](./cards/35.md) | `aihub/stations/**` · `aihub/chat/chat.service.ts` · `aihub/generate/generate.service.ts` · `prisma/ai-print/**` · `ai-print-api/.env.example` (**after ۳۳ commits — shared .env.example**) | E⁺ | `impl-build` | ۱۱ | ✅ verified (SMO-M13: ۱۰/۱۰ مستقل با دو stub روی 4130/4131؛ `UsageRecord` تکراری ۰؛ `tsc` داخل کانتینر پاک؛ env بایت‌به‌بایت بازگشت. شکاف: سرویس استخر لاگ ندارد ⇒ کارت ۳۸) — `aihub.module.ts` یک import افزایشی (`StationsModule`) بیرون paths، الگوی موجود | `3384625c` + `5131f4a8` |
| [۲۸](./cards/28.md) | `dashboard/console/**` minus `_security`/`_actions` · `api/console/sessions/**` · `lib/console/{client,types,sse}.ts` · `config/menu.ts` (1 line) | C | `impl-build` | ۱۲ (after ۲۹) | ✅ verified (SMO-M14، مرورگر واقعی CDP با ۲۸+۳۹+۴۰): فهرست سه ایستگاه با state ✅، MEMBER ⇒ ۴۰۴، بی session ⇒ ۴۰۱، ۳۷۵/۱۲۸۰ ✅، رشد زنده‌ی timeline با SSE ی همان مسیر (offset 2428→2563→2672 در ۵۵s؛ پنجره‌ی ۳۰s ی UI روی سشن bursty صفر داد)، `tsc`/card-audit پاک. ⚠️ ردیف ۵ (بی `SESSION_CONSOLE_URL`) آزمون‌پذیر نیست — `client.ts` ی `DEFAULT_BASE_URL` دارد. (FAIL ی SMO-M13 ⇒ ۳۹ + ۴۰) | `fff73938` |
| [۱۷](./cards/17.md) | schema smart-org (`StaffAiAccess`, **after ۲۹**) + migrations · `api/staff-access/**` · users `ai-access-dialog.tsx`/`users-table.tsx` · `lib/ai/staff-access.ts` · `api/chat/stations/route.ts` | C | `impl-build` | ۱۲ (after ۲۹) | ✅ verified (SMO-M13: ۸/۸ مستقل، ردیف ۸ با CDP در ۳۷۵/۱۲۸۰، بی خطای کنسول، `tsc` پاک. جمله‌ی «درگاه هنوز مسیر ۱ را برای او فعال نمی‌داند» با `gatewayLive:false`. ADMIN هم مثل MEMBER فیلتر می‌شود (فقط OWNER معاف — طبق کارت). وصل‌کردن `assertStationAllowed` ⇒ کارت ۳۶) | `f07dc2c3` + `29c93179` + `3656ce61` |
| [۳۶](./cards/36.md) | `lib/ai/stations.ts` · `api/chat/stations/route.ts` (**after ۱۷**) · `api/chat/route.ts` (**SMO-M13 transfer:** پذیرش `pool` + فراخوان `assertStationAllowed` ی کارت ۱۷ — امروز `pool` را با ۴۰۰ «ایستگاه ناشناخته» رد می‌کند) · chat station picker · `chat/strings.ts` · `.env.example` | C | `impl-feature` | ۱۲ (after ۳۵, ۱۷) | ⚠️ verify FAIL (SMO-M13): UI/picker/۴۰۳ های station صریح ✅، ولی 🔴 MEMBER ی بی grant بی `station` ⇒ `201` مسیر ۱ (`route.ts:126` چک را فقط با station می‌زند) ⇒ کارت ۴۱؛ ایستگاه واقعی در `ChatMessage.events` نیست ⇒ کارت ۴۲. fixture: `09120090010` (grant pool)، `09120090011` (بی grant) | `1d96943a` |
| [۳۲](./cards/32.md) | `services/claude-runner/{server.js,.env.example,README.md,__checks__/**}` — ⚠️ **`config.js` is forbidden** (SMO-M11 prompt + Saeed's route-1 policy): the readonly profile must live outside it. README also: replace stale «No systemd unit/Autostart» with a pointer to `aatilis_ops/…/docs/02-services/claude-runner.md` (office-server CORE-M21) | — | `impl-build` | ۱۲ | ✅ verified (SMO-M13: ۶/۶ مستقل؛ `config.js` بایت‌به‌بایت یکسان؛ یک اجرای واقعی روی 127.0.0.1:4039 ⇒ ابزارها فقط Glob/Grep/Read/WebFetch/WebSearch، بی bypass؛ runnerهای 4030–4032 دست نخوردند) | `d2715f6c` |
| [۳۸](./cards/38.md) | `services/ai-print-api/src/aihub/stations/**` (from ۳۵) | E⁺ | `impl-chore` | ۱۲ (parallel with ۳۶) | ✅ (SMO-M13: یک فایل، فقط لاگ JSON ی `pick`/`failover`/`all_stations_exhausted`؛ `tsc` داخل کانتینر پاک) | `5e4764ec` |
| [۳۹](./cards/39.md) | `lib/console/auth/csrf.ts` · `api/console/nonce/**` · `api/console/unlock/**` (from ۲۹) | C | `impl-build` | ۱۲ (parallel with ۳۶، ۴۰) | ✅ verified (SMO-M14، مرورگر واقعی CDP با ۲۸+۳۹+۴۰): ۶/۶ curl بازتولید، GET ی nonce بی `Origin` در مرورگر ⇒ ۲۰۰، دستگاه `card-39-smoke` ثبت | `c2b2fff4` |
| [۴۰](./cards/40.md) | `dashboard/console/**` minus `_security` · `lib/console/{client,types,sse}.ts` · `api/console/sessions/**` · `services/session-console/**` (فقط علت `SESSIONS_LIST`) (from ۲۷/۲۸) | C | `impl-build` | ۱۲ (parallel with ۳۶، ۳۹) | ✅ verified (SMO-M14، مرورگر واقعی CDP با ۲۸+۳۹+۴۰): ۴/۵ — `scrollWidth` ۳۷۵ ⇒ ۳۶۰ (فهرست و جزئیات)، poll ۳s و retry مطابق کامیت، بی fallback ی تمام‌صفحه. ⚠️ ردیف ۵ (توقف ۱۰s ی session-console) آزموده نشد — دستور verify «ری‌استارت نکن» بود؛ فقط گزارش کارگر | `fb489ce9` |
| [۴۱](./cards/41.md) | `api/chat/route.ts` (from ۳۶) · `api/chat/[id]/messages/route.ts` (access check) · `lib/ai/staff-access.ts` · `lib/ai/__checks__/**` | C | `impl-build` | ۱۲ 🔴 فوری | ✅ verified (SMO-M14، با ۴۳): حمله‌های a–f همه رد شدند (revoke فوری روی گفتگوی تازه و موجود، قاچاق route/model/station، grant ی OLLAMA ی SQL ⇒ ۴۰۳، مرز workspace ⇒ ۴۰۴)؛ ۱۲/۱۲ چک، `tsc` پاک، grant ها به خط مبنا برگشتند. (verify نیمه‌ی SMO-M13: حمله‌ی d ❌ ⇒ کارت ۴۳) | `2b83c943` |
| [۴۳](./cards/43.md) | `lib/ai/staff-access.ts` · `lib/ai/__checks__/**` · `api/staff-access/**` (station/route consistency) | C | `impl-build` | ۱۲ 🔴 فوری (after ۴۲) | ✅ verified (SMO-M14، حمله‌محور با ۴۱ — بالا). کارگر ۴/۴ (SQL `pool/OLLAMA` ⇒ ۴۰۳، API ⇒ ۴۰۰، `pool/CLAUDE_CODE_OWNER` ⇒ ۲۰۱، ۱۲ چک PASS). قاعده‌ی نهایی (SMO-M14): ردیف `StaffAiAccess` **فقط مسیر ۱** است — `station` همیشه `pool` یا ایستگاه Claude است و مسیرهای ۲/۳ این جدول را نمی‌خوانند. ردیف ۲ ی test کارت ۱۷ (`zeynali/OLLAMA` ⇒ ۲۰۰) با این کنار رفت ⇒ دیالوگ = کارت ۴۴ ⇒ verify ی حمله‌محور ۴۱+۴۳ | `7eb82076` |
| [۴۴](./cards/44.md) | `dashboard/users/_components/ai-access-dialog.tsx` (+ رشته‌هایش) | C | `impl-feature` | ۱۲ (after ۴۳) | 🔵 کارگر ۳/۳ (`tsc` پاک؛ `pool/CLAUDE_CODE_OWNER` ⇒ ۲۰۰ و revoke؛ دود: انتخاب‌گر مسیر حذف، خطای ۴۰۰ داخل دیالوگ). verify ی مرورگری با موج بعد | `3d2dabe5` |
| [۴۲](./cards/42.md) | `adapters/contract.ts` (additive) · `aihub/chat/**` · `api/chat/[id]/messages/route.ts` (**after ۴۱**) · `lib/ai/**` minus `staff-access.ts` | E⁺ + C | `impl-build` | ۱۲ (after ۴۱) | ✅ verified ردیف ۱–۲ (SMO-M14): پیام واقعی `pool` ⇒ `done.station` = `events.station` = `UsageRecord.model` = `redman`؛ failover با stub روی `saeed` (`172.17.0.1:4133`، trap) ⇒ `quota_exhausted` ⇒ `redman`، یک UsageRecord برای دو تلاش؛ دو `tsc` پاک؛ env ی درگاه بایت‌به‌بایت (`64abd5c2…`، پشتیبان `~/.local/state/smart-org-verify/aip.env.pre-v42`)؛ سه ایستگاه `available`؛ ردیف stub ی قدیمی در `StationAvailability` نیست. ⚠️ ردیف ۳ (UI نام ایستگاه را نشان نمی‌دهد) آزموده نشد — `GET /api/chat/[id]` ردیف خام با `events` را برمی‌گرداند ⇒ با verify ی مرورگری موج بعد | `902db9a1` + `87dd83a5` |
| [۳۰](./cards/30.md) | `services/session-console/**` (from ۲۷) · `api/console/actions/**` · `dashboard/console/_actions/**` | C+ | `impl-build` | ۱۳ | ✅ ساخته (SMO-M15): ۸/۱۰ تست زنده روی TST (۶ = بازبینی کد، ۸/۹/۱۰ پاس)؛ دو باگ حین تست رفع شد (race فایل موقت جانشین، شرط بیش‌ازحد سخت‌گیر پرچم)؛ `tsc` پاک بعد از `d572696d`. 🔵 **نمانده:** دیالوگ‌های `_actions` از `session-detail.tsx` (مسیر کارت ۲۸) صدا زده نمی‌شوند ⇒ کارت وصل‌کننده؛ تست ۶ زنده نشد؛ verify ی مرورگری منتظر i18n | `bce93524` `58f63837` `09f08537` `d572696d` |
| [۳۱](./cards/31.md) | `features/session-console/HANDOFF_TO_OFFICE_SERVER.md` · `apps/smart-org/package.json` (2 scripts) · `.env.example` — **SMO-M12:** HANDOFF باید یادآوری کند uid ی `svc-smart-org` به دو خط `dev-localport-guard` (`3019:3019 1000 panel`، `4033:4033 1000 session-console`) با ویرگول افزوده شود (CORE-M22، ۰۷/۲۳) | — | `impl-chore` | ۱۳ | 🔵 کارگر (SMO-M14): HANDOFF با شش خواسته و اعداد سنجیده (پنل `*:3019`، کنسول `127.0.0.1:4033`، guard دو خط موجود، state file ی گم‌شده‌ی `$CLAUDE_JOB_DIR` ⇒ `~/.local/state/smart-org-session-console/`). تصمیم مدیر: پیش‌فرض bind = `0.0.0.0` (A4 ی سعید و ردیف ۱ ی test مقدم بر خط ۱۸ ی کارت)؛ `SMART_ORG_HOST=127.0.0.1` ⇒ LAN رد (سنجیده روی 3029) | `644f7cc5` + `be4fc524` + `1e9162ad` |
| [۳۴](./cards/34.md) | `features/staff-access/HANDOFF_TO_OFFICE_SERVER.md` | — | `impl-chore` | ۱۳ | 🔵 کارگر (SMO-M14): سند سه‌بخشی با اعداد سنجیده (`sec01` نیست؛ `tech01` uid 1001 بی docker/sudo؛ guard دو خط پنل/کنسول؛ `StaffAiAccess` = فقط مسیر ۱). تحویل به سرور دفتر = کار بعد از verify | `af6d77dd` |
| [۳۷](./cards/37.md) | `features/staff-access/WORKSTATION.md` · `scripts/ops/ops-sales-export.sh` | — | `impl-build` | ۱۳ | 🔵 کارگر ۵/۵ (SMO-M14): `ls-remote` Gitea ⇒ timeout ۲۰s؛ dry-run ۰ مسیر ممنوع؛ اجرای واقعی به `/tmp` ⇒ ۳۱۵ فایل فقط در ۴ درخت allow-list؛ اجرای دوم idempotent؛ `aatilis_ops` بایت‌به‌بایت دست‌نخورده | `c1b6825e` + `7ae793c9` |
| [۱۹](./cards/19.md) | `services/transcriber/**` (new) · `api/chat/transcribe/**` (new) · `lib/voice/**` (new) · `packages/core/s3/src/index.ts` (one additive method) · `apps/smart-org/{package.json,tsconfig.json,next.config.ts}` (one `@atlas/s3` line each) · `pnpm-lock.yaml` (that importer) · `apps/smart-org/.env.example` (additive) · `docs/smart-org/features/voice/**` (new) | C+ | `impl-build` | ۱۴ (after ۳۰ per ROUTE2_BRIEF; paths disjoint from ۳۰, so parallel is allowed under the 2-worker cap) | ✅ ساخته (SMO-M15): چک ۱۲/۱۲، رونویسی واقعی `fa-turbo` ⇒ «چوگان» ۹s، ۴۰۱/۴۰۳/۴۱۵/۴۱۳، MinIO: قاعده‌ی `expire-7d` + ۷ کلید فراداده + sidecar. 🔵 verify مستقل: ۲۰۰ از راه پنل و رونویسی زنده‌ی دوباره نسنجیده (RAM dev ~۱–۲گیگ < گیت ۲۵۶۰MB) | `efd0c090` `02b3ef57` `82663a23` |
| [۲۰](./cards/20.md) | `dashboard/chat/components/composer.tsx` · `dashboard/chat/components/voice-input.tsx` (new) · `dashboard/chat/strings.ts` (additive) | C | `impl-feature` | ۱۵ (after ۱۹) | 🔵 ساخته (SMO-M15): `eslint` پاک، `tsc` پاک؛ جریان مرورگری (میکروفون ⇒ متن در جعبه) نسنجیده — پنل از worktree به‌خاطر نبود `apps/smart-org/i18n` ی کامیت‌شده ۵۰۰ می‌دهد | `847d957f` |
| [۴۵](./cards/45.md) | `components/session-rail/**` (new) · `lib/rail/**` (new) · `dashboard/chat/page.tsx` · `chat/components/chat-workspace.tsx` · `chat/components/conversation-list.tsx` (**delete**) · `chat/strings.ts` (additive) | C | `impl-metronic` | **۱۶ (A)** | 🔵 ساخته؛ audit ی SMO-M18 (۰۸/۰۵) پاک: سه کامیت داخل مسیرها، `tsc` پاک، `conversation-list` فقط در کامنت‌های `// Source:`. رشته‌ها در `components/session-rail/strings.ts` نه `chat/strings.ts`؛ `page.tsx` لازم نشد. verify ی مرورگری = verify ی پایانی موج C | `7258ab68` `baf14040` `f851f5de` |
| [۴۷](./cards/47.md) | `services/session-console/**` (from ۳۰) | — | `impl-build` | **۱۶ (A)** | ✅ verified (impl-verify، SMO-M18، ۰۸/۰۵) ۱۰/۱۰: wake روی `45c440a2` ⇒ ۲۰۰ با pid؛ wake دوم ⇒ `409 session_running`، تعداد سشن‌های zeynali پیش/پس ۷۴/۷۴ (بی کپی)؛ ۴۰۴/۴۰۱/۴۲۹ (سطل جدا)؛ ۵۰۳ و `missing_respawn_flags` روی نسخه‌ی scratch ی پورت 14033؛ اوج VmHWM ≈ ۲۵۳MB (گیت ۱۰۲۴ می‌ماند)؛ ۴۰۳۳ دست‌نخورده | `4eccf922` `66777ddf` |
| [۴۶](./cards/46.md) | `chat/components/chat-workspace.tsx` (**from ۴۵**) · `dashboard/console/page.tsx` · `console/components/console-workspace.tsx` · `console/components/session-list.tsx` (**delete**) · `console/strings.ts` (additive) · `config/menu.ts` (1 line) | C | `impl-feature` | **۱۷ (B)** | 🔵 ساخته؛ audit ی SMO-M18 پاک (۶ فایل داخل مسیر، `tsc`/`eslint` پاک، menu یک سطر). انحراف موجه: prop ی اختیاری `onSessionsChange` در `rail.tsx` (مسیر ۴۵) برای «یک حلقه‌ی poll». کارگر: رگرسیون پیام ۲۰۰+`done`، MEMBER ⇒ ۴۰۴؛ موارد ۱/۳/۴/۶/۷ نسنجیده (دستگاه pin نشده). verify ی اول (بی مرورگر): enroll با curl ⇒ `enrolledNewDevice:true` و sessions ۴۰۴⇒۲۰۰؛ MEMBER ⇒ ۴۰۴؛ یک poll ی ۶s (کد)؛ redirect ی console سمت کلاینت (`router.replace`) نه ۳۰۲. مرورگری ⇒ verify ی Playwright/CDP 9222 | `cff07a39` |
| [۴۹](./cards/49.md) | schema smart-org (**two columns only**) + migrations · `apps/smart-org/prisma/schema.prisma` · `api/chat/[id]/attach/**` (new) · `api/chat/[id]/messages/route.ts` · `lib/ai/console-bridge.ts` (new) · `lib/ai/__checks__/console-bridge.check.ts` (new) | A+C | `impl-build` | **۱۷ (B)** | ✅ verified بخشی (impl-verify، SMO-M18): امنیت mint ی `write` امن — فقط پس از `verifyUnlockToken(…,'spawn')` (`console-bridge.ts:159`)، فقط به `consoleWriteFetch`، بی Set-Cookie؛ مستقلاً تکرار شد ۲/۵/۶/۷/۱۱ (ردیف `45c440a2` ۱/۱، کل ۷۴/۷۴؛ UsageRecord ۲۳۰⇒۲۳۰؛ قطع ⇒ ERROR)؛ ۱/۳/۴/۸/۹/۱۰ فقط ادعای کارگر. audit ی SMO-M18 پاک. کارگر ۱۱/۱۱: wake-first ⇒ pid تازه، ردیف‌های `45c440a2` پیش/پس ۱/۱؛ `UsageRecord` ۲۲۷⇒۲۲۷ برای ۴ پیام چسبیده و ۲۲۷⇒۲۲۸ برای نچسبیده؛ `STREAMING` = ۰؛ check ۱۹/۱۹؛ اولین delta ≈ ۱۲.۵s. ⚠️ انحراف امنیتی برای verify: کوکی unlock یک کلاس دارد و `/message` فقط `write` می‌پذیرد ⇒ پس از wake با کوکی `spawn`، سرور یک توکن `write` تازه با `issueUnlockToken` می‌سازد (`33138b00`). UI ی ۵۰: اول step-up `write`، و اگر ۴۰۳ با `verbClass:'spawn'` آمد step-up دوم | `4ca6a7f0` `5ed91517` `2af333d3` `33138b00` |
| [۴۸](./cards/48.md) | `api/console/actions/wake/**` (new) · `console/_actions/wake-dialog.tsx` (new) · `_actions/hooks.ts` (additive) · `_actions/strings.ts` (additive) · `console/components/session-detail.tsx` | C | `impl-build` | **۱۸ (C)** | 🔵 ساخته؛ audit ی SMO-M18 پاک (دو کامیت داخل مسیر، tsc پاک). کارگر: ۱ (۴۰۳ spawn؛ write ⇒ ۴۰۳)، ۳ (۲۰۰ pid تازه، ۷۴⇒۷۴)، ۴ (۴۰۹ با جمله‌ی فارسی، ۷۴/۷۴ دو بار)، ۴۲۹ فارسی، ۵ (۵۰۳ ۳۴۴۱/۹۹۹۹۹۹ روی scratch 14048 + تابع ترجمه)، ۶ (دو سطر WAKE، بی توکن)؛ ۲ و ۷ نسنجیده (قفل `next dev` در سطح پروژه — دو next dev هم‌زمان روی یک checkout نمی‌شود). verify ی مستقل لازم | `931652cd` `0b271390` |
| [۵۰](./cards/50.md) | `chat/components/chat-workspace.tsx` (**from ۴۶**) · `chat/components/message-bubble.tsx` · `message-thread.tsx` · `chat/components/attach-session-dialog.tsx` (new) · `chat/types.ts` · `chat/strings.ts` (additive) | C | `impl-feature` | **۱۸ (C)** | ⬜ | |

**One transfer chain, one owner at a time.** `services/ai-print-api/src/aihub/aihub.module.ts` is the single integration point: card ۳ creates it and registers it in `app.module.ts` once; then **۳ → ۴ → ۵ → ۷ → ۱۱ → ۱۲**, each taking ownership only after the previous card commits. Every link is in a different wave, so no two owners are ever live. Each adapter ships its own Nest module contributing to the `AI_HUB_ADAPTERS` multi-provider token — **no card edits another card's adapter file, and nothing but this chain touches `app.module.ts`.** If a card finds `aihub.module.ts` already importing a module it was told to add: stop, the previous card is unfinished.

> ⚠️ **`c45e5059` یک کامیت آلوده است (۱۴۰۵/۰۷/۱۸).** کارت ۱ و ۱۳ هم‌زمان کار کردند و کارگر ۱۳ بی `git status` کامیت کرد: کار هر دو کارت درست در آن است، **به‌علاوهٔ** سه فایلِ staged شدهٔ `SMO-M3` (`tasks/landing/PACK.md`، `cards/13.md`، `cards/15.md`) زیر پیام این pack. revert نشد — revert کار `SMO-M3` را از گیت بیرون می‌برد (PLAN.md تلهٔ ۱۱). محتوای آن سه فایل مال `SMO-M3` است و دست‌نخورده. **درس:** دو کارت chore را در یک نوبت موازی نفرست مگر هر دو پیش از کامیت `git diff --cached --stat` را چک کنند.

## Decisions recorded by `SMO-M5` (۱۴۰۵/۰۷/۲۱)

Saeed's four decisions are in `HANDOFF.md`; these are the consequences I drew from them and acted on. Each one is a decision taken **inside** the HANDOFF envelope, not a new one.

| # | decision | why / evidence |
|---|---|---|
| ۱ | **Card ۲ was finished, not restarted.** Saeed's decision ۱ said verify first, and on FAIL "restart the card". An independent `impl-verify` run measured the failure precisely: both `schema.prisma` copies were already correct (`prisma migrate diff` reproduced the on-disk `migration.sql` exactly), the client regenerated cleanly, and the **only** defects were a missing hand-written partial unique index in `migration.sql` (`grep "IS NULL"` → 0 matches) and the migration never having been applied (`aip_db` last applied `20260927055548_add_usage_metering`). The three acceptance queries read `0,0,0` against the required `2,2,1`. | Throwing away +298 correct lines to re-derive them would have cost a second `impl-build` budget for no gain. The measured defect list went into the dispatch prompt instead, which is `IMPLEMENTATION_MANAGEMENT.md` §۱ («مجهولِ سنجیده یک کارت معمولی است»). A backup of all three files was taken first — `/tmp/smo-m5-card2-backup-20261013-0212/` — so decision ۱'s "do not delete without a backup" clause is satisfied either way. |
| ۲ | **Card ۱۴ created** to carry decision ۳ (route ۱ on `~/.local/bin/claude`) rather than reopening card ۶. | Card ۶ is committed (`563a3121`, verified: 7 files, all under `services/claude-runner/**`, nothing stray). `IMPLEMENTATION_MANAGEMENT.md` §۴-۵ says a card does not change after dispatch, so the correction is a new card that owns the same directory after card ۶ released it. Card ۱۴ also closes card ۶'s acceptance case ۵ — **the real-binary run card ۶ never performed**, because the binary was blocked on login on ۱۴۰۵/۰۷/۱۸. |
| ۳ | **Card ۸ moved 🔴 BLOCKED → ⬜.** Both of its blocks are gone: decision ۲ transferred `packages/core/database/prisma/smart-org/**` from landing card ۲ to this card, which *is* the explicit ownership transfer the old block text demanded. | The old block read "not «when it looks done» — a message, answered". Saeed answering directly outranks a message to `SMO-M3`, which has been stale ۲.۹ days. |
| ۴ | **`apps/smart-org/` is not committed as one unit.** The tree is entirely untracked and holds **both** phase-0 card ۵'s skeleton (mine, per decision ۲) and `SMO-M3`'s uncommitted landing work (`lib/public/**`, `app/(showcase)/**`, `i18n/**`, …, all listed under "Not ours"). It is being inventoried and split before anything is staged. | This is exactly the `c45e5059` failure mode one level up: a single `git add apps/smart-org` would commit another live session's work under this pack's message, and `PLAN.md` trap ۱۱ says the revert is worse than the commit. |
| ۵ | **House rule ۴ rewritten: the `nexus` container does not exist.** Not stopped — absent. Measured twice today (`docker start nexus` → "No such container"; `docker ps -a` lists none). | Every card in this pack that runs host `pnpm` was being told to do something impossible. Re-creating the container is host/ops work, **not this pack's** (`IMPLEMENTATION_MANAGEMENT.md` §۱ rule ۳) — it is listed for Saeed in `HANDOFF.md` instead of being fixed here. |
| ۶ | **Card ۱۵ left uncommitted, deliberately.** Its own pass bar made typecheck non-negotiable, and the failure was **not** the registry-mirror exception I had carved out. The skeleton stays untracked for now, re-sequenced to run after card ۸. | Committing an app that does not typecheck to save it from being untracked would trade a real defect in `main` for a hypothetical `rm`. The worker refused correctly and did not stub `@prisma/smart-org-client` — that path belongs to card ۸, and a stub would have been a second owner of card ۸'s design. |

🔴 **A hidden ordering dependency the pack did not record: card ۸ must land before card ۱۵.** Measured by card ۱۵'s own run on ۱۴۰۵/۰۷/۲۱ and confirmed by me directly. The untracked skeleton does **not** typecheck without card ۸'s generated Prisma client:

```
lib/db.ts(3,30):   error TS2307: Cannot find module '@prisma/smart-org-client'
lib/db.ts(18,15):  error TS2307: Cannot find module '@prisma/smart-org-client'
lib/auth.ts(14,14): error TS2305: Module '"@/lib/db"' has no exported member 'WorkspaceRole'
```

Three files import the generated client directly — `lib/db.ts` (imports `PrismaClient`, then `export * from`), `types/next-auth.d.ts` (`WorkspaceRole`), `next.config.ts` (`outputFileTracingIncludes`) — and `lib/auth.ts` fails transitively through `lib/db.ts`'s re-export. **84 of the 87 files are unaffected**; this is one cause, not a sign the skeleton is unsound. `eslint .` is already clean (and note `next lint` **no longer exists in Next 16** — use `node_modules/.bin/eslint .`).

⚠️ **How this was missed, written down because the mistake was mine and not the scout's.** I asked `impl-scout` whether `apps/smart-org/package.json` references `@prisma/smart-org-client`. It answered correctly: **no**, zero occurrences. I then generalised that one literal fact into "the skeleton builds without card ۸" and wrote that into card ۱۵ as a measured premise. The generated client is a **tsconfig-path/workspace** import, not a `package.json` dependency — the same class of gap root `AGENTS.md` already documents for `turbo prune` ("only sees real `package.json` dependencies, not tsconfig path aliases"). **The lesson is about the question, not the answer: ask "does it typecheck", not "is it in package.json".** Card ۱۵ was written to invite exactly this rejection ("if that turns out false, that is a finding worth reporting precisely") and the worker took the invitation instead of stubbing out another card's paths, which is the behaviour to keep.

## Outcomes recorded by `SMO-M6` (۱۴۰۵/۰۷/۲۱)

| کارت | کامیت | شاهد و انحراف |
|---|---|---|
| ۳ | `6c1dd6a4` | `card-audit.sh` تمیز (۱۲ فایل، `app.module.ts` دقیقاً ۲ خط — زنجیرهٔ انتقال سالم است). ۷ از ۷ مورد پذیرش پاس، و `usedRial\|callCount` ⇒ `19500000\|10` یعنی شمارندهٔ اتمی زیر ۱۰ نویسندهٔ هم‌زمان درست است. **یک شکاف دیدم که audit نمی‌دید و با `impl-verify` بستمش:** کارگر عمداً `@atlas/persian-date` را نزد (دلیل موجه: پکیج frontend است و `toGregorian()` ش fallback ی `jYear+621` دارد که **بی‌صدا** شکست می‌خورد) و مرز ماه جلالی را با `Intl('fa-IR-u-ca-persian')` خودش نوشت — ولی **هیچ‌کدام از ۶ مورد پذیرش مرز ماه را لمس نمی‌کند**، پس می‌توانست چند روز غلط باشد و همه سبز بماند. بازبین مستقل کد را **اجرا** کرد در برابر یک مرجع جداگانه‌نوشته: اسفند ۱۴۰۳ (کبیسه، ۳۰ روز) ✓ · اسفند ۱۴۰۴ (غیرکبیسه، ۲۹ روز) ✓ · فروردین ۳۱ روزه و مهر ۳۰ روزه ✓ · و گذار دقیقاً روی نیمه‌شب تهران می‌افتد بی off-by-one، یعنی تلهٔ `toISOString()` ی `AGENTS.md` اینجا نیست. **CONFIRMED.** قید صادقانهٔ بازبین: مرجع هم ICU است، پس چک بین‌کتابخانه‌ای نیست. |
| | | **انحراف‌ها:** یک چک مالکیت افزونه داخل `MeteringService` (افزونگی عمدی — باگ آنجا اشتراک سعید را به مشتری می‌دهد) · شمارنده با یک `INSERT … ON CONFLICT DO UPDATE … RETURNING` به‌جای read+UPDATE، که زیر ۱۰ نویسنده بی‌رقابت ثابت شد · **هم‌زمانی ۱ ی مسیر ۱ پیاده نشد** و به کارت ۴ منتقل شد (قفل باید در طول فراخوان ارائه‌دهنده نگه داشته شود و فراخوانی هنوز وجود ندارد) — **در `cards/04.md` به‌صورت بند 🔴 ثبتش کردم تا گم نشود**؛ سقف تعداد روزانه (`AI_HUB_OWNER_DAILY_CALL_CAP`، پیش‌فرض ۳۰۰) پیاده شد. |
| ۱۵ | `a03e6fcb` | ۸۹ فایل (۸۸ زیر `apps/smart-org/**` + `pnpm-lock.yaml`)، دقیقاً عدد انتظار. `tsc --noEmit` پاک · `eslint .` پاک · `next build` موفق (فقط یک هشدار بی‌خطر CSS ی مترونیک). **ترتیب ۸ → ۱۵ درست بود:** کلاینت بازتولیدشدهٔ کارت ۸ هر چهار خطای `TS2307`/`TS2305` ی اجرای قبلی را پاک کرد. `card-audit.sh` **یک مورد گزارش کرد و آن مورد نقص نیست**: سه فایل `i18n/**` هنوز untracked‌اند، که همان استثنای عمدی کارت است (کار `SMO-M3`). چک دقیق را خودم زدم: `git show --stat a03e6fcb --name-only \| grep '^apps/smart-org/i18n/'` ⇒ **۰**. `pnpm-lock.yaml` دقیقاً ۱۰۵+/۰−. ⚠️ یک زبر: `apps/smart-org/node_modules` دیگر symlink نیست، یک پوشهٔ واقعی است (drift ی کارت ۵ فاز ۰) — کارگر `node_modules/.bin/eslint` ی خود اپ را زد. |
| ۸ | `8fb62441` | `card-audit.sh` تمیز (۳ فایل، همه داخل مالکیت، چیزی بیرون stage نشده). سه کوئری پذیرش را **خودم** دوباره زدم: **۲، ۴، ۰**، و `node_modules/@prisma/smart-org-client` با `ChatConversation` بازتولید شده است. سه انحراف، هر سه موجه: (الف) فیلدهای رابطهٔ معکوس (`chatConversations`) به `Workspace` و `User` اضافه شد — بلوک Prisma ی `CHAT_GATEWAY_PLAN.md` §۲ آن را جا انداخته بود و Prisma هر دو سر رابطه را لازم دارد؛ (ب) `prisma format` چهار خط رابطهٔ `User` را هم‌تراز کرد — دیف را دیدم، هر چهار خط عیناً برمی‌گردند، حذف واقعی نیست؛ (ج) `apps/smart-org/prisma/schema.prisma` اصلاً وجود نداشت و ساخته شد (کپی بایت‌به‌بایت، طبق `AGENTS.md` ریشه). همچنین `SMART_ORG_DATABASE_URL` ی کانفیگ به `db:5432` اشاره می‌کند که از میزبان resolve نمی‌شود؛ کارگر فقط برای دو فراخوان CLI روی خط فرمان `localhost:5432` داد و **هیچ فایلی عوض نشد** — ولی این یک زبر واقعی است برای هر کارت بعدی که Prisma را از میزبان بزند. |

⚠️ **و یک تصحیح که ریشه‌اش همان خطای کارت ۱۵ است، یک سطح بالاتر.** `SMO-M5` از «`docker start nexus` روی dev شکست می‌خورد» نتیجه گرفت «هیچ `pnpm` میزبانی کار نمی‌کند» و آن را در `AGENTS.md`، قاعدهٔ ۴ ی همین pack، و دو کارت نوشت. غلط بود: nexus روی **LXC 102** است و روی dev `socat` پورت `8081` را می‌برد — `curl http://localhost:8081/repository/npm/is-odd` ⇒ **200** (سنجش `CORE-M13` با واسطهٔ `PMO-M1`، و سنجش مستقل من). هر چهار جا در `73ccca30` اصلاح شدند. **الگوی مشترک این دو خطا را در retro ببینید: یک واقعیتِ تحت‌اللفظیِ درست، که به یک قاعدهٔ کلیِ غلط تعمیم داده شد.** پرسش درست «آیا `docker start nexus` کار می‌کند؟» نبود، «آیا نصب از رجیستری کار می‌کند؟» بود — دقیقاً همان‌طور که پرسش درست «آیا در `package.json` هست؟» نبود، «آیا typecheck می‌شود؟» بود.

🟢 **تصمیم سعید ۱۴۰۵/۰۷/۲۱ دربارهٔ ترتیب و معیار «تمام» — با واسطهٔ `PMO-M1`، ثبت‌شده توسط `SMO-M6`.**
نقل سعید: «کار پنل که تموم شد برای همین موضوعی که داریم در claude انجام می‌دیم، یک رابط درست شد که به فنی و منشی بدم
و از طریق پنل خودمون با این زیرساخت‌ها در ارتباط باشند، بعد به مدیر smart-org بده که لندینگ را پیاده‌سازی کنه.»

| اثر | |
|---|---|
| **معیار «تمام» ی این pack** | یک رابط کارکننده که **۰۴ (فنی)** و **۰۲ (منشی/فروش)** از پنل خودمان با این زیرساخت کار کنند — نه صرفاً کامیت‌شدن کارت‌ها. یعنی کارت‌های ۹ و ۱۰ (رابط کاربر) مرکز ثقل‌اند، نه حاشیه |
| **ترتیب** | بقیهٔ کارت ۵ فاز ۰ و کل pack لندینگ **بعد از** این تحویل به مدیر smart-org می‌رسند |
| **یک استثنای صریح** | اگر بخشی از کارت ۵ فاز ۰ برای **خودِ رابط چت** لازم است (نمونهٔ خود سعید: `dev:smart-org` در `package.json` ریشه)، همان بخش به این pack می‌آید. ⚠️ `SMO-M6` این را **اجرا نکرد** — در ۱۶۵k بود و §۵ موج تازه را منع می‌کند؛ برای جانشین به‌صورت کارت ثبت می‌شود، نه ادیت مدیر |

## Decisions recorded by `SMO-M7` (۱۴۰۵/۰۷/۲۱)

| # | decision | why / evidence |
|---|---|---|
| ۱ | **Card ۱۶ created** to carry Saeed's "one explicit exception" — the slice of phase-0 card ۵ that the chat interface itself needs. | His «تمام» criterion is ۰۴ and ۰۲ using the interface from our panel, and cards ۹/۱۰ have nowhere to run today. `SMO-M6` recorded this as the successor's job, as a card rather than a manager edit. Scoped to **one** added line in root `package.json` (session B's file) plus a new `.env.example`; a compose service and a `launch.json` entry are **deliberately excluded** and stay session B's — whether dev needs durable serving is a decision for after ۹ and ۱۰ exist. |
| ۲ | **The blocker was configuration, not code.** `apps/smart-org` already boots — `next dev` ⇒ `✓ Ready in 206ms` on `3019`, which is the app's **own** declared port (`apps/smart-org/package.json`), free in both `docker-compose.dev.yml` and `.claude/launch.json`. | Measured before the card was written, so card ۱۶ spends its budget on the unknown (can a human **log in**) instead of rediscovering this. `db:seed:smart-org` already exists; the seeded user is `09120000001` / `atlas1234`; `auth.ts:121` requires `NEXTAUTH_SECRET`; `.env.local` is covered by `.gitignore:27` and no `.env.example` existed. |
| ۳ | **The `dotenv` item in the seed stays a measurement, not a premise.** Card ۱۶ is told to run the seed and find out, and to add the import line **only if it actually fails**. | This is the phase's named failure pattern — a true literal fact generalised into a false rule. The earlier record said the issue was unresolved; nobody had tested it. Either outcome is a reportable answer. |

⚠️ **A sizing mistake of mine worth recording, because it cost a dispatch.** I sent "boot the app and establish five facts" to `impl-scout`, which hit its 20-turn limit having reported nothing. The *question* was right (closed on the outcome — "what would stop a worker opening the dashboard?" — not on a symptom like "is `dev:smart-org` in `package.json`?"), but the **agent tier was wrong**: multi-step "measure it by trying" work is not scout-sized, however few lines its answer is. Resuming it with a strict "report what you already have, 15 lines, no new lines of investigation" recovered the full answer for ~26k tokens. **The rule to keep: `impl-scout` is for questions answerable by reading; anything that has to be *run* needs a worker tier.**

### Outcome of card ۱۶ (`SMO-M7`)

| کارت | کامیت | شاهد و انحراف |
|---|---|---|
| ۱۶ | `fab258e5` + `b68568b5` | هر دو کامیت تمیز و دقیقاً در دامنه (۲۵+۱ خط، و ۶ خط). `git branch`/`git worktree list` تمیز؛ `.env.local` در هیچ کامیتی نیست. **یک `impl-verify` ی مستقل هر سه ادعا را سنجید:** (۱) `pnpm dev:smart-org` از ریشه **واقعاً** بالا می‌آید — `▲ Next.js 16.2.10 (Turbopack) · ✓ Ready in 213ms` روی `3019`؛ (۲) login مستقل با کوکی پاک‌شده ⇒ `/dashboard`، و `/api/auth/session` یک session واقعی برمی‌گرداند (`role: OWNER`). `/dashboard` یک ۴۰۴ ی طبیعی Next است نه حلقه‌ی redirect — یعنی auth سالم است و فقط صفحه‌ی داشبورد (کارت ۱۰) نیست؛ (۳) مورد `dotenv` ی seed **نمی‌زند** — تأیید شد. |
| | | **انحراف (موجه، و «سنجیده»ی مدیر را تصحیح کرد):** `apps/smart-org/app/api/auth/[...nextauth]/route.ts` **اصلاً وجود نداشت** ⇒ `/api/auth/csrf` ⇒ ۴۰۴ و login غیرممکن. کارگر یک کپی ۶ خطی از vakil-yar گذاشت، در کامیت **جدا**، با توضیح اینکه از قلم‌افتادگی کارت ۱۵ است. من در کارت نوشته بودم «بلاک‌کننده پیکربندی است نه کد» و **غلط بود**. |
| | | ⚠️ **شرط ۱ در گزارش کارگر ثابت نشده بود و خودش هم همین را گفت:** پورت ۳۰۱۹ مشغول بود (سروری که عامل قبلی جا گذاشته بود) پس اسکریپت را با **بازرسی** تأیید کرده بود نه اجرا. بازبین سرور سرگردان (`pid 570407`) را کشت و اجرا کرد ⇒ نتیجه درست بود، ولی **استدلال، آزمون نیست**. |

🔴 **دو یافته‌ی بازبین که مال کارت ۹ و ۱۰ است، نه کارت ۱۶ — در `cards/09.md` ثبت شد:**
۱. `apps/smart-org/app/api/health/` یک پوشه‌ی **خالی** است (هیچ `route.ts`)، همان الگوی `[...nextauth]`. `curl /api/health` ⇒ **۴۰۱ نه ۴۰۴**، یعنی شکاف ماسک شده است نه دیده‌شدنی.
۲. ⚠️ **و توضیح بازبین برای آن ۴۰۱ غلط بود — الگو بار چهارم.** گفت «middleware ی smart-org مسیر `/api/*` را می‌گیرد»، ولی `apps/smart-org/middleware.ts` **وجود ندارد**. دروازه‌ی واقعی `apps/smart-org/proxy.ts` است: **Next 16 نام `middleware.ts` را به `proxy.ts` عوض کرده.** هر کسی که برای پیدا کردن دروازه‌ی auth دنبال `middleware.ts` بگردد نتیجه می‌گیرد «دروازه‌ای نیست» — که برای کارتی که مسیر `app/api/chat/**` را می‌سازد خطای گرانی است.

### Outcome of card ۴ (`SMO-M7`)

| کارت | کامیت | شاهد و انحراف |
|---|---|---|
| ۴ | `487fbba8` + `412e43df` | `card-audit.sh` روی **هر دو** کامیت تمیز (۱۱ فایل و ۲ فایل، همه داخل مالکیت). زنجیره‌ی انتقال را خودم چک کردم: `aihub.module.ts` دقیقاً **یک خط import** گرفته (`GenerateModule`) و `app.module.ts` از کارت ۳ به بعد **دست نخورده** است. هیچ شاخه/worktree ی تازه، و `services/ai-print-api/.env` ی موقتِ تست پاک شده و کانتینر به حالت پیش‌فرض برگشته. ۵ از ۵ مورد پذیرش با خروجی واقعی گزارش شد (`[fake-adapter echo] سلام` · `k-1` ⇒ دقیقاً `1` · `k-2` ⇒ `402` · group-by ⇒ `OK|1` و `QUOTA_EXCEEDED|1` · `route is null` ⇒ `0`). **یک `impl-verify` ی هدفمند هر چهار چیزِ بیرون از دید audit را سنجید ⇒ هر چهار CONFIRMED، هیچ تناقضی.** (الف) **هم‌زمانی ۱:** بازبین به اثباتِ خودنوشته‌ی کارگر تکیه نکرد — قفلِ `hashtext('ai_hub_owner_route_v1')` را از یک session ی **خام `psql`، بیرون از اپ**، شش ثانیه نگه داشت و در همان حال `curl` ی واقعی مسیر ۱ در **۶۷ms** جواب `429 route_concurrency_limit` گرفت (نه ۶ ثانیه بلاک). این ثابت می‌کند قفل یک advisory lock ی واقعیِ cross-connection است نه mutex ی درون‌پروسه‌ای که فقط در چک خودِ کارگر واقعی به نظر برسد. به‌علاوه ۵ جفت `curl` ی حقیقتاً هم‌زمان: ۲ جفت رقابت کردند و در هر دو **دقیقاً یکی ۲۰۰ و دیگری ۴۲۹** — هرگز دو ۲۰۰، و شمارنده‌ی سقف روزانه در ۱۰ فراخوان یکی‌یکی بالا رفت بی دوبار‌شماری. (ب) **قاعده‌ی subject جعلی:** با `AI_HUB_OWNER_SUBJECT` ی **unset** — هدر نبود ⇒ ۴۰۳، خالی ⇒ ۴۰۳، غلط ⇒ ۴۰۳، و **حتی subject ی دقیقاً درست ⇒ ۴۰۳**، یعنی فاجعه‌ی `undefined === undefined` وجود ندارد. بعد از set کردن، فقط تطبیق دقیق ⇒ ۲۰۰ با `route: CLAUDE_CODE_OWNER`. (ج) **گارد production:** با `NODE_ENV=production` + `AI_HUB_FAKE_ADAPTER=1` و بی break-glass، adapter ثبت **نشد**، لاگ `error` ی بلند داد، و فراخوان زنده `502 provider_error` گرفت **نه echo ی بی‌صدا**. (د) **پنج مورد پذیرش** با اعداد واقعی: `[fake-adapter echo] سلام` · `k-est` ⇒ ۰ ردیف · `k-1` ⇒ دقیقاً `1` · `k-2` ⇒ `402` · group-by شامل `OK` و `QUOTA_EXCEEDED` · `route is null` ⇒ **۰**. چک همسایگی: `priceRial` در ~۱۵ فراخوان زنده همیشه رشته سریالایز شد (`"248"`, `"0"`) و `JSON.stringify` هیچ‌وقت throw نکرد. بازبین `.env` ی موقتش را پاک کرد و کانتینر را به حالت پیش‌فرض برگرداند (هر چهار متغیر unset، health ⇒ ۲۰۰، `git status` تمیز). |
| | | **هم‌زمانی ۱ (بندِ 🔴 ی منتقل‌شده از کارت ۳) پیاده شد:** `OwnerRouteLockService` با `pg_try_advisory_xact_lock(hashtext('ai_hub_owner_route_v1'))` — قفل **جهانی** (کلید ثابت، نه per-tenant)، در طول عمر تراکنشی که فراخوان adapter را می‌پیچد، و **non-blocking**: فراخوان دوم **رد می‌شود** (`429 route_concurrency_limit`) نه صف. دلیل انتخاب رد به‌جای صف موجه است: صف یعنی یک اتصال HTTP باز + یک اتصال pool رزرو، پشت یک اجرای کند `claude` CLI. ⚠️ اثباتش را **خودش** نوشته بود (`__checks__/owner-route-lock.check.ts`) — ضعیف‌ترین نوع شاهد، و همین الان مستقل سنجیده می‌شود. |

🔴 **سه انحراف کارت ۴ که کارت‌های پایین‌دست را عوض می‌کنند — در خودِ آن کارت‌ها ثبت شد، نه فقط اینجا:**

۱. **`AI_HUB_ADAPTERS` به‌عنوان multi-provider token وجود ندارد و نمی‌تواند وجود داشته باشد.** NestJS مکانیزم عمومی `multi:true` ندارد (فقط برای `APP_GUARD` و امثالش hard-code شده)، و دو ماژول خواهر که همان token را provide کنند **بی‌صدا یکدیگر را سایه می‌کنند** نه تجمیع. جایش `AiHubAdapterRegistry` ساخته شد — یک singleton ی `@Global()` با ثبت‌نام در `onModuleInit()`. **کارت ۷ · ۱۱ · ۱۲ باید در registry ثبت‌نام کنند، نه در token.** قرارداد توسعه در `adapters/contract.ts` مستند است.
۲. **هدر `X-Atlas-Subject` اضافه شد و در `data-model-extraction.md` §۸-۴ مستند نیست.** فهرست هدرهای مستند هیچ راهی برای حمل `subjectRef` ی هر کاربر نداشت، که یعنی هر `AiRouteGrant` ی subject-scoped — از جمله کل داستان «درخواست مسیر ۱ ی جعلی ⇒ ۴۰۳» — دست‌نیافتنی می‌مانْد. اختیاری است و نبودش به grant ی پیش‌فرض workspace برمی‌گردد. server-to-server است پس `allowedHeaders` ی CORS دست نخورد. **کارت ۵ و ۹ باید این هدر را بفرستند.**
۳. **replay ی idempotent، `output.text` ی اصلی را بازنمی‌سازد.** retry با `Idempotency-Key` ی شناخته‌شده **پیش از** route resolution و هر خواندن سهمیه چک می‌شود و بی فراخوان دوباره‌ی adapter کوتاه می‌شود (قوی‌تر از «دوبار نشمار»: سهمیه‌ی تمام‌شده بعد از فراخوان اصلی، retry ی خودش را خراب نمی‌کند) — ولی متن پاسخ جایی ذخیره نمی‌شود. **کارت ۹ نباید روی بازگشت متن در replay حساب کند.**

### Outcome of card ۵ (`SMO-M8`, ۱۴۰۵/۰۷/۲۱)

| کارت | کامیت | شاهد |
|---|---|---|
| ۵ | `1d0ca5f7` | `card-audit.sh` تمیز (۶ فایل، همه داخل مالکیت، `tsc` پاک). `aihub.module.ts` دقیقاً یک import (`ChatModule`). کارگر به سقف ۱۱۰ نوبت خورد و با `SendMessage` ادامه داد. **`impl-verify` ی مستقل با اجرا، شش مورد — هر شش CONFIRMED:** (الف) **قفل در طول کل stream:** ناظر `psql` ی خام بیرون اپ `pg_try_advisory_lock` را در ۱، ۳ و ۵ ثانیه ⇒ `f`، بعد از پایان ⇒ `t`؛ `/v1/generate` ی هم‌زمان ⇒ `429` در ۱۵ms. (ب) **قطع کلاینت:** `timeout --signal=KILL 2 curl` ⇒ یک ثانیه بعد قفل آزاد (پیش از پایان طبیعی ۴ ثانیه‌ی باقی‌مانده — یعنی adapter واقعاً ایستاد)، دقیقاً ۱ رکورد `OK` با توکن > ۰. (ج) همان `Idempotency-Key` دو بار هم‌زمان ⇒ ۱ رکورد، بی شارژ دوباره. (د) ۴۰۲/۴۰۳ JSON ی ساده پیش از هر بایت SSE. (ه) پیش‌فرض بی‌تأخیر سالم. (و) یادداشت زیر. |

سه یافته‌ی کارگر که audit نمی‌دید و بازبین تأیید کرد: (۱) `request.on('close')` ی خود Nest در این استک **هرگز** روی قطع واقعی شلیک نمی‌کند — بی `request.socket.once('close')` لغو کلاینت هزینه را متوقف نمی‌کرد؛ (۲) ثابتِ سطح ماژول env را پیش از `loadEnvironmentVariables()` می‌خواند (همیشه ۰)؛ (۳) `@HttpCode(200)` لازم بود (همان تله‌ی ۲۰۱ ی کارت ۴).

برای کارت‌های بعد: **قاب SSE** = هر `data:` خودِ JSON ی `AiHubEvent` است و فیلد `event:` ندارد — روی `type` تفکیک کن. خطای وسط stream یک رویداد `error` درون‌باند است نه کد HTTP. **replay ی idempotent** = فقط `usage` + `done` بی `text_delta` (خطا یا جواب خالی نیست). `providerSessionId` در `AiHubGenerateRequest` ی `contract.ts` فیلد ندارد — به‌صورت duck-typed عبور می‌کند؛ کارت ۷ باید رسمی‌اش کند یا گزارشش دهد.

⚠️ **دو واقعیت پیکربندی dev، پیش‌وجود، مال کارت ۵ نیستند:** (۱) کانتینر پیش‌فرض `AI_HUB_FAKE_ADAPTER` ندارد ⇒ `/v1/chat` و `/v1/generate` هر دو `502 no ai-hub adapter registered`؛ هر تست یک `.env` ی موقت می‌خواهد ⇒ **کارت ۷ و ۹ موازی نمی‌روند** (هر دو همان `.env` را می‌نویسند و همان کانتینر را restart می‌کنند). (۲) `AIPP_FALLBACK_USD_TOMAN_RATE` unset ⇒ نرخ ۱ تومان ⇒ `priceRial = 0` (`exchange-rate.service.ts:110-114`) — برای ۰۴/۰۲ روی dev گزارش مصرف ریالی صفر نشان می‌دهد.

### Outcome of card ۹ (`SMO-M8`, ۱۴۰۵/۰۷/۲۱)

| کارت | کامیت | شاهد |
|---|---|---|
| ۹ | `5266d319` | `card-audit.sh` تمیز (۱۲ فایل، `tsc` پاک؛ کارگر `eslint` و `next build` را هم سبز گزارش کرد). کارگر یک بار به rate limit خورد و ادامه داد. **`impl-verify` ی مستقل با اجرای HTTP، هر هشت مورد CONFIRMED:** (الف) **یک انسانِ login‌شده چت می‌کند** — ساخت گفتگو ⇒ ۲۰۱، stream تا `done`، پیام دستیار `DONE` با متن؛ (ب) چ‌ت۲ روی HTTP: مالک ۲۰۰، ADMIN ی همان workspace ۲۰۰ ولی ارسال ⇒ `403 read_only`، MEMBER ی غیرمالک ⇒ **۴۰۴**، `workspaceId` ی قاچاقی در body/query بی‌اثر؛ (ج) passthrough: اولین `text_delta` در ۰٫۰۴s، `done` در ۳٫۳s؛ (د) ۴۰۲/۴۰۳ به JSON ی تایپ‌دار، نه ۵۰۰؛ (ه) قطع کلاینت ⇒ `ERROR` با متن ناقص، دقیقاً ۱ `UsageRecord`؛ (و) توکن خام tenant در هیچ لاگی نیست (۰ تطابق)، و `UsageRecord.subjectRef` = شناسه‌ی کاربر — یعنی `X-Atlas-Subject` واقعاً رسید؛ (ز) هر چهار route بی کوکی ⇒ ۴۰۱ و با کوکی داده‌ی واقعی (گیت `proxy.ts`). |

**دو شکاف که کارت ۷ می‌بندد (بازبین تأیید کرد):** (۱) `ChatConversation.providerSessionId` **هیچ‌جا نوشته نمی‌شود** — همیشه `null`؛ بی آن `--resume` ی کارت ۷ چیزی برای ادامه ندارد. (۲) `ChatMessage.usageRecordId` همیشه `null` است چون `AiHubUsage` در `contract.ts` شناسه‌ی رکورد را حمل نمی‌کند.
**برای کارت ۱۰:** ارسال دوباره = پیام تازه و شارژ تازه (مسیر «تلاش دوباره» ی بی‌هزینه وجود ندارد — دکمه‌ی retry ی بی‌صدا نساز)؛ گفتگوی دیگران برای ADMIN را از اول فقط‌خواندنی نشان بده (`viewerIsOwner`). ⚠️ callback ی NextAuth این اپ `/api/auth/callback/password` است، نه `credentials` (شناسه‌ی provider `password` است) — دستور curl ی کارت ۹ غلط بود. env های تازه: `AI_HUB_BASE_URL`، `SMART_ORG_AI_TOKEN_ENC_KEY` — باید به `apps/smart-org/.env.example` (مالکش کارت ۱۶ بود، بسته) اضافه شوند؛ کارت ۷ می‌گیرد.

### Outcome of card ۷ (`SMO-M8`, ۱۴۰۵/۰۷/۲۱)

| کارت | کامیت | شاهد |
|---|---|---|
| ۷ | `edb2b851` + `56cb5b7d` | دامنه‌ی هر دو کامیت تمیز، `tsc` ی هر دو (`ai-print-api`، `smart-org`) پاک — خودم زدم. کارگر یک بار به سقف ۱۱۰ نوبت خورد و ادامه داد. **`impl-verify` ی مستقل — PASS با یک شکاف:** (الف) `--resume` واقعی: پیام دوم ⇒ `"text":"۴۲"`، هر دو فراخوان یک `providerSessionId`، هر دو `UsageRecord` با `route=CLAUDE_CODE_OWNER`، `priceRial=0`، `costUsd>0` — **از مسیر curl ی درگاه**؛ ساق پنل را کارگر اجرا کرد و بازبین فقط کدش را خواند (برای صرفه‌ی سهمیه) ⇒ **ساق پنل مسیر ۱ با اجرای مستقل اثبات نشده**؛ (ب) `someone-else` با سطر grant ⇒ ۴۰۳، runner بی توکن ⇒ ۴۰۱؛ (ج) **رگرسیون کارت ۵ بعد از جابه‌جایی نوشتن صورت‌حساب به پیش از `done`:** قطع کلاینت ⇒ ۱ رکورد و قفل فوراً آزاد؛ قفل در وسط stream ⇒ `f`؛ کلید هم‌زمان ⇒ ۱ رکورد؛ (د) `usage.providerSessionId` فقط مسیر ۱، `done.usageRecordId` همه‌ی مسیرها؛ (ه) بی env ⇒ ثبت نمی‌شود + ۵۰۲، توکن در هیچ لاگی نیست؛ (و) runner مشغول ⇒ `429 route_concurrency_limit` نه ۵۰۰. واقعی‌ها: کارگر ۶ فراخوان، بازبین ۲. |

⚠️ **مسیر باینری کهنه است:** `~/.local/bin/claude` روی dev **وجود ندارد**؛ باینری واقعی `/usr/local/bin/claude` → `/opt/claude/current/claude`. `services/claude-runner/README.md` (کارت ۱۴) و `HANDOFF_TO_OFFICE_SERVER.md` (کارت ۷) هنوز مسیر قدیم را «تصمیم‌شده» می‌گویند — اصلاح مستندی، کارت chore ی بعدی.
**برای کارت ۱۰:** `429 route_concurrency_limit` یک حالت جدا «Claude Code مشغول است» می‌خواهد. مسیر ۱ با یک `AiRouteGrant(subjectRef=<user.id>, route=CLAUDE_CODE_OWNER, isDefault=true)` + `AI_HUB_OWNER_SUBJECT=<همان id>` روی گفتگو می‌نشیند (بی انتخاب‌گر route).

## Decisions recorded by `SMO-M8` (۱۴۰۵/۰۷/۲۱) — تصمیم سعید با واسطه‌ی `PMO-M3` (کار باز ۱۲ ی کارتابل PMO)

نقل سعید: «فعلا هم به claude code هایی که داریم چت می کنیم وصل بشه، یعنی هم ایستگاه سعید و هم redman و ollama … همچنین whisper … برای گرفتن دستورات از طریق صوت و پاسخگویی فعلا از طریق متن».

| # | اثر بر pack | وضعیت |
|---|---|---|
| ۱ | **کارت ۱۱ (Anthropic API) فعلاً لازم نیست** | ⏸ کنار گذاشته |
| ۲ | **کارت ۱۲ (Ollama) از بلاک درآمد.** pve1 خاموش است؛ سرور دفتر (ادامه ۹) یک Ollama ی فقط-CPU روی server01 بالا می‌آورد (endpoint تا ۰۷/۲۲ ۱۲:۰۰). base URL **از env**، تا pve1 بعداً هم وصل شود. تا رسیدن endpoint روی قرارداد adapter با stub | ⬜ |
| ۳ | **مسیر Claude Code برای کارمندان (۰۴، ۰۲)** روی دو ایستگاه سعید: `saeed` و `redman` — هر دو روی همین dev، همان کاربر لینوکس `saeed`، redman با `~/.config/Claude-redman` (`aatilis_ops/tools/claude-station/stations.json`). ⇒ کارت‌های تازه‌ی ۱۷ (فهرست مجاز subject + هم‌زمانی ۱ به ازای ایستگاه) و ۱۸ (runner ی دوم + adapter ی چندایستگاهی) | 🔴 **منتظر سیاست مجوز** — شرط PMO: دسترسی کارمند **bypass نباشد** (کلید root ی Proxmox روی همین ماشین است). پیشنهاد `SMO-M8` (Read/Glob/Grep/WebSearch/WebFetch، بی Bash/Edit/Write، `permissionMode: default`، cwd ی sandbox) پیش سعید است. `config.js` دست نمی‌خورد؛ ۱۷/۱۸ برای کارمند باز نمی‌شوند تا تأیید |
| ۴ | **ورودی صوتی با Whisper ی موجود dev** (`aatilis_ops/tools/transcribe`، مدل‌ها در `~/.cache/aatilis-whisper/`)، پاسخ متنی ⇒ کارت‌های تازه‌ی ۱۹ (route ی رونویسی + wrapper) و ۲۰ (دکمه‌ی میکروفون). **صوت ۷ روز در MinIO ی smart-org نگه داشته می‌شود با پاک‌شدن خودکار**، با فراداده‌ای که تکرار رونویسی با مدل دیگر را ممکن کند (برای مقایسه‌ی مدل‌ها) | ⬜ بعد از ۹ / ۱۰ |
| ۵ | **ترتیب ۹ ← ۷ ← ۱۰ نمی‌شکند.** کارت‌های تازه بعد از ۱۰، جز ۱۲ که مسیرش جداست | — |

## Decisions recorded by `SMO-M11` (۱۴۰۵/۰۷/۲۳، AskUserQuestion روی دو طرح `28c14abd`) — 🔴 مرجع؛ دوباره نپرس

> سعید: «این را هرجا که لازمه مستند کن که مجدد سوال نشه، این بار بیستمی هست که به این موضوع جواب میدم».

### ۱. حساب و مجوز اشتراک Claude — **جواب نهایی** (نقل کامل)

«اینکه که به یک کارمند یک اشتراک بخوام اختصاص بدم که امکان پذیر نیست، چون حداکثر نیمی از یک سشن را می تونن پر کنن و بیشتر اون مصرف نمیشه و اکثرا خودم با تسک هایی که پخش می کنم سشن ها را پر می کنم. الان هم می خوام به ازای این 3 ایستگاه که ایجاد شده، یک پشت یک پارچه دیده بشه، و هر کدام به پایان رسید، چه محدودیت ساعتی، چه محدودیت هفتگی به اون یکی دیگه سوییچ بشه و پشت کار پرسنل و من خیلی مشخص نباشه که از کدوم ایستگاه داره استفاده میشه، ollama ها هم همینطور یعنی برای تسک هایی که مناسب هست، ollama ها هم طبق ایستگاه هایی که ایجاد شده ازشون، شناخته بشه و این ایستگاه های کاری توسط یک مدیر اصلی (مدیر کارسپاری به نظرم مناسب باشه) مشخص بشن و به اون ها کار تحویل بشه که به طور مثال مدیر اصلی تسک ها یک سشن از claude باشه که زیر دستش از sub agent هایی از ollama ها و مدل های سبک تر claude استفاده کنه که کار را کم هزینه تر پیش ببرن و چون سطح پایین تر هستند، بعد از پیاده سازی کد، بررسی کند مدیر سشن و در صورت نیاز اصلاح، تکمیل و یا دستیار دیگری برای اصلاح بفرستد. این روال ها پس در مجموع همه زیر مجموعه خودم هستند و طرف حسابشون من هستم و پرسنل به صورت مقطعی کار من را پیش میبرند و اکی میکنند و چون این مجموعه سازمان هوشمندی که داره ساخته میشه پایلوت هست و می خوایم کاربری ش را تست کنیم، سخت نمیگیرم برای این اکانت ها، ولی برای سرویس دادن به سایر سازمان های هوشمند atlas ai که قبلا همون ai-print بود را ایجاد می کنیم که همین مدیری هست که ایستگاه ها و توکن ها و قوانین سازمان هوشمند و api های هوش مصنوعی که به صورت دلاری پرداخت میشه میزنیم. این در توسعه اون ماژول لحاظ می کنیم. ولی برای سازمان خودمون حساسیتی نداریم تا سازمان هوشمند کامل بشه»

| معنا برای طراحی | |
|---|---|
| اشتراک جدا برای کارمند | ❌ نه. کارمندان سازمان خود سعید روی **همان سه ایستگاه** کار می‌کنند |
| «استخر ایستگاه‌ها» | سه ایستگاه (`saeed`، `redman`، `zeynali`) **یک استخر یکپارچه**‌اند؛ پایان سهمیه‌ی ۵ساعته یا هفتگی یکی ⇒ سوییچ خودکار به دیگری، برای کاربر نامرئی. Ollamaها هم ایستگاه‌اند (برای کارهای مناسب) |
| توزیع کار | یک **مدیر اصلی** (پیشنهاد سعید: «مدیر کارسپاری») ایستگاه‌ها را تعیین و کار را تحویل می‌دهد؛ مدیر = یک سشن Claude که زیرعامل‌های Ollama و Claude ی سبک‌تر را می‌راند، کد آن‌ها را بازبینی و اصلاح می‌کند. این همان لایه‌ی هماهنگ‌کننده‌ی چ‌ت۴ است |
| قاعده‌ی «مسیر ۱ فقط سعید» | برای **سازمان خود سعید در دوره‌ی پایلوت برداشته شد**. برای **سازمان‌های دیگر** (مشتری‌های atlas ai، همان ai-print) سر جایش است: آن‌جا ایستگاه، توکن، قوانین و APIهای دلاری فروخته می‌شوند — در توسعه‌ی آن ماژول |

### ۲. بقیه‌ی جواب‌ها

| سؤال | جواب سعید |
|---|---|
| کاربر لینوکس پنل (A1) | **`svc-smart-org` جدا**؛ کنسول روی `saeed` |
| عامل دوم کنسول (A2) | **پیامک** (`@atlas/sms` + جدول `OTP` ی موجود) — نه TOTP |
| سشن تازه از پنل (A3) | «مدیر تازه از نسخه اول کنسول فقط در ادامه زنجیره امکان پذیر هست، ایجاد یک زنجیره جدید مدیر در یک موضوع جدید در ابتدا توسط شخص من (saeed) انجام میشود که بعدا به مدیر توسعه سازمان سپرده میشه که در صورت تایید و از طریق پیامی که هر مدیری به مدیر توسعه سازمان میده بررسی میشه درخواست و با توجه به قواعد پیاده سازی شده، اگر تایید بود ایجاد میشود زنجیره جدید مدیران، اگر نیاز به تایید بود که صف می شود درخواست و اگر هم رد بود که رد می شود. ولی در ادامه یک زنجیره که قبلا تعریف شده … مشکلی نیست و به صورت خودکار مدیران و با تایید کارشناس فنی و یا اپراتور، به سشن بعدی انجام میشود.» ⇒ v1: **جانشین در زنجیره‌ی موجود ✅** (با تأیید کارشناس فنی/اپراتور) · **زنجیره‌ی تازه ❌** (فقط سعید؛ بعداً صف درخواست نزد «مدیر توسعه سازمان») |
| مرز شبکه (A4) | **LAN + WireGuard** (`127.0.0.1` + `192.168.2.11` با nft) |
| CLI ی خود ۰۴ (B2) | **نه** — «فقط خواندن» فقط مسیر پنل است |
| WebFetch کارمند (B3) | **روشن با قاعده‌ی خروجی** per-uid (شبکه‌ی داخلی بسته؛ nft = کار سرور دفتر) |
| cwd کارمند (B4) | «یک ایستگاه مجزای کاری باشه در یک یوزر جدا با clone جدا که از طریق gitea مدیریت بشه pull و push … و PR بزنه پس از پایان یک تسک و تست کامل که بیاد روی ریپو اصلی، دقیقا مثل تیم های حرفه ای و آماده ci/cd برای پروژه ها. همچنین برای منشی و دسترسیش روی قرارداد نوشتن و پروپوزال نوشتن باز باشه به aatilis_ops فعلا و پس از تایید قرارداد توسط من، فایل های اون هم به پروژه اصلی برگرده با محدودیت دسترسی به پوشه های نالازم روی ops که ربطی به پروپوزال یا قرارداد ها یا اطلاعات مشتریان نداره. ولی ابزارها و اینا را در دسترس دستیارش باشه که بتونه براش درست کنه. منشی چون در مورد PR و اینا چیزی نمی دونه، مدیر کارسپاری مدیریت این کار را بر عهده میگیره و هر فرایندی که تایید هست را پس از بررسی به صورت خودکار sync می کنه با پروژه اصلی و PR ش را انجام و تایید می کنه. بعدا erpnext هم در مسیرش قرار میگیره …» |

⚠️ **پیامد:** طرح B (`staff-access/DESIGN.md`) و کارت ۳۳ (مسیر `CLAUDE_CODE_STAFF`) بر فرض «اشتراک جدا یا فقط Ollama» نوشته شده بودند و باید با بند ۱ بازنویسی شوند. «استخر ایستگاه‌ها» و «ایستگاه کاری Gitea/PR» و «مدیر کارسپاری» قلم‌های تازه‌اند. impl-verify ی ۱۲/۲۶/۲۶b: **PASS** — CDP، ۷۰ گام رشد متن در ~۲۲٫۵s، `ollama/OLLAMA/0/0/226`؛ ایستگاه `zeynali` از UI جواب داد؛ ۴۰۳ها درست.

## Decisions recorded by `SMO-M15` (۱۴۰۵/۰۸/۰۴) — route 2 = voice, cards ۱۹/۲۰

Source: [`ROUTE2_BRIEF.md`](./ROUTE2_BRIEF.md) (Saeed's SMO-M8 item ۴, nothing new decided there). Card ۱۱ stays ⏸, card ۱۲ is done ⇒ the remaining work is voice. Architecture choices made inside that envelope by the architect, each measured on dev:

| # | decision | why |
|---|---|---|
| ۱ | Whisper runs behind a **separate loopback service** (`services/transcriber`, `127.0.0.1:4036`, user `saeed`, shared token), **not** `child_process` from Next | The panel runs as `svc-smart-org`, which cannot read `/home/saeed` by design (CORE-M28); faster-whisper and the weights exist only there. Same shape as `session-console` (4033). One process holds the single concurrency slot, OOM/nice control and temp cleanup; a Next route cannot (HMR, several workers) |
| ۲ | **One spawn of the unchanged `aatilis_ops` CLI per request**, no resident model | Peak RSS 3.08 GB (`fa-large`), ~2 GiB available, a second run was OOM-killed. RAM is returned between requests; the tool stays the single source (no copied model table — the service imports it) |
| ۳ | **Concurrency 1 + 2 waiters, a free-memory gate, `oom_score_adj=1000`, nice 10** | The LXC is shared (6 vCPU, no swap, cgroup `oom_kill 6`): an unguarded run kills a colleague's `next-server`, not itself |
| ۴ | **Panel owns storage**; bucket `smart-org-voice`, key `<workspaceId>/<date>/<uuid>`, one JSON sidecar per model run, a bucket lifecycle rule of 7 days set idempotently from code via a new additive `@atlas/s3` method | Tenancy by key prefix; sidecar-per-model is what makes "re-run with another model and compare" possible; code-set lifecycle survives a fresh MinIO in any deployment |
| ۵ | **Caps:** 8 MiB body (under Next 16's silent 10 MiB `proxyClientMaxBodySize`), magic-byte sniff before storage, one in-flight per user; duration cap and timeout are **measured** by card ۱۹, not guessed | — |
| ۶ | **Voice access = chat access**: OWNER, or ≥1 active `StaffAiAccess` grant; else `403` | The brief's "same membership + staff-access as chat" |
| ۷ | **LAN HTTP has no microphone** (not a secure context) ⇒ card ۲۰ falls back to an audio file picker | Mic-in-browser for staff needs HTTPS on the panel — an office-server/Saeed decision, not a card |

## Outcome of brief item ۱ (`SMO-M10`, ۱۴۰۵/۰۷/۲۲–۲۳)

معیار سعید: «از پنل به یک سشن Claude Code روی هر ایستگاه پیام بدهد و جواب را **حین تولید** ببیند». ✅ **روی هر سه ایستگاه** (`saeed`، `redman`، `zeynali` — سومی به تصمیم سعید ۱۴۰۵/۰۷/۲۳ اضافه شد).

| | شاهد |
|---|---|
| علت «لحظه‌ای نبودن» | runner بی `--include-partial-messages` اجرا می‌شد ⇒ هر پیام یک‌جا. کارت ۱۸ اضافه کرد + dedupe ی پیام کامل |
| `impl-verify` ی نهایی (مرورگر واقعی، CDP) | طول متن هر ۳۰۰ms: redman ۸ گام، zeynali ۹ گام، saeed ۵ گام پیش از پایان؛ اولین تکه ~۴٫۵–۴٫۸s. پیام دوم در بافت («سکوت»). fixture های سهمیه ۱۰/۱۰ و busy-release ۳/۳. کاربران: MEMBER ⇒ ۴۰۳، عضو غیرفعال ⇒ بی session. runnerها فقط روی `172.17.0.1:4030/4031/4032`؛ توکن در هیچ لاگی نیست. `tsc` هر دو پاک. همه‌ی ۱۳ کامیت داخل مالکیت کارت‌ها |
| حالت زنده‌ی dev (عمداً بازمانده) | سه runner با `services/claude-runner/scripts/start-stations.sh` (pid در `.runtime/*.pid`)؛ `services/ai-print-api/.env` بی fake adapter با `CLAUDE_RUNNER_STATIONS`؛ `apps/smart-org/.env.local` با `SMART_ORG_CLAUDE_STATIONS`؛ ورود سعید = OWNER `09120000001`. **بعد از ری‌استارت LXC runnerها خودکار بالا نمی‌آیند** — systemd کار سرور دفتر است، نه این pack |
| ⚠️ `6f5dff71` | کارت ۲۱ تغییر کامیت‌نشده‌ی کارت ۲۴ در `lib/auth.ts` را در `d4f64239` جارو کرد (مسابقه‌ی add/commit با وجود مسیر صریح) و با کامیت برگشتی درستش کرد؛ نسخه‌ی نهایی = `aa2f4190`، تأیید verify |
| «false busy» ی redman | علت اول (خطای عمومی) پیدا و بسته شد: پیام سهمیه فقط روی stderr بود و به adapter نمی‌رسید. «مشغول است» ی دوم بازتولید نشد (busy و قفل هر دو درست آزاد می‌شوند) — اگر تکرار شد، یادداشت در `HANDOFF_TO_OFFICE_SERVER.md` |
| باز، بیرون این pack | فوتر `@atlas/ui` سال میلادی «2026 ©» نشان می‌دهد (core، همه‌ی اپ‌ها) · `favicon.ico` ی smart-org ۴۰۴ · سیاست ابزار مسیر ۱ (`permissionMode: default`، بی Bash/Edit) تصمیم سعید است · قلم‌های ۲–۴ بریف شروع نشده‌اند |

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
| ۱۵ | `impl-build` | the files already exist, so this looks like a chore — but the card's gate is a clean `typecheck`/`lint`/`build` on an app nobody has ever built, and a build failure has to be *diagnosed* (is it the missing registry mirror, or a real defect?) before the commit/no-commit rule can be applied. That judgement is not a chore's |
| ۱۴ | `impl-build` | a README correction is chore-sized, but the card's real content is **running the real `claude` binary through the runner** — card ۶'s acceptance case ۵, which card ۶ never ran. A failure there is a bug in `server.js`'s stream handling, and the worker has to be able to read and fix it |
| ۱۹ | `impl-build` | a new process-spawning service with a concurrency slot, OOM/timeout/abort kill paths and temp cleanup on a memory-starved shared LXC, plus a new workspace dependency and a lifecycle rule — infrastructure, and the numbers it must set are measurements |
| ۲۰ | `impl-feature` | one component following two in-repo patterns (bazaar's secure-context gate, the Metronic upload slot); every decision — slot, fallback, never-auto-send — is made in the card |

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

## Cards ۴۵–۵۰ — «پنل جای claude.ai/code» (طراحی `SMO-M17`، ۱۴۰۵/۰۸/۰۴)

خواسته‌ی سعید (امروز، اولویت بالا) چهار بند دارد: (۱) **یک** ریل چپ سبک Claude Code به‌جای دو سایدبار، با فیلترهای group/sort/show/search؛ (۲) گفتگویی که به یک سشن کنسول **چسبیده** باشد — پیام سعید به همان سشن می‌رود و پاسخ در حباب‌های چت می‌آید؛ (۳) دکمه‌ی **«بیدار شدن»** برای سشن‌هایی که با idle یا retire ی کم‌حافظگی بسته شده‌اند؛ (۴) دیده‌شدن سشن‌ها فقط برای OWNER/PlatformAdmin با دستگاه pin‌شده.

### امواج (سقف ۲ کارگر هم‌زمان، zeynali)

| موج | کارت‌ها | چرا زودتر نمی‌شود |
|---|---|---|
| **۱۶ (A)** | **۴۵** (ریل) · **۴۷** (فعل `wake` در سرویس) | هیچ وابستگی. مسیرها کاملاً جدا (`apps/smart-org/**` در برابر `services/session-console/**`) ⇒ یک نوبت موازی |
| **۱۷ (B)** | **۴۶** (کارگاه یکپارچه) · **۴۹** (پل سمت سرور) | ۴۶ به ریل ی ۴۵ نیاز دارد. ۴۹ به چیزی از موج A نیاز ندارد ولی مسیرش با ۴۶ تلاقی ندارد (`api/chat` + schema در برابر `dashboard/console`) ⇒ موازی |
| **۱۸ (C)** | **۴۸** (مسیر و دیالوگ wake) · **۵۰** (رابط پل) | ۴۸ به فعل ۴۷ و به جای‌گیری تازه‌ی `session-detail` (۴۶) نیاز دارد؛ ۵۰ به ۴۹ و ۴۶. مسیرهاشان جداست (`dashboard/console/**` در برابر `dashboard/chat/**`) ⇒ موازی |

### زنجیره‌ی انتقال — یک مالک در هر لحظه

`apps/smart-org/app/dashboard/chat/components/chat-workspace.tsx`: **۴۵ → ۴۶ → ۵۰**، هر حلقه فقط پس از کامیت حلقه‌ی قبل، و هر سه در موج‌های متفاوت ⇒ هیچ‌وقت دو مالک زنده نیست. همان قاعده‌ی `aihub.module.ts` ی بالای همین فایل. اگر کارتی دید فایل از قبل چیزی را دارد که قرار بود خودش اضافه کند: **بایست**، حلقه‌ی قبلی تمام نشده.
`services/session-console/**` از کارت ۳۰ به **۴۷** برمی‌گردد و بعد از آن تا پایان این موج‌ها باز نمی‌شود (۴۸ آن را لمس نمی‌کند).

### دیده‌شدن — در هر سه کارتِ رابط صریح نوشته شده

- **سشن‌ها:** فقط `Membership.role === OWNER` ی فعال **یا** `PlatformAdmin`، **و** دستگاه pin‌شده (`lib/console/auth/gate.ts`). رد ⇒ `404` نه `403`. در UI یعنی بخش «سشن‌های کنسول» ی ریل و دکمه‌ی «اتصال به سشن» **اصلاً رندر نمی‌شوند** — نه خاکستری، نه با توضیح.
- **گفتگوها:** owner-scoped می‌مانند (`ChatConversation.ownerUserId`؛ چ‌ت۲). هیچ‌کدام از این شش کارت گیت دسترسی تازه‌ای سمت سرور نمی‌سازد و هیچ‌کدام `lib/ai/staff-access.ts` یا `lib/console/auth/**` را ویرایش نمی‌کند.

### پنل آزمون — ۳۰۱۹ را نسنج

۳۰۱۹ کلون `/srv/smart-org/atlas-platform` (کاربر `svc-smart-org`) است و **کامیت‌های تازه را ندارد** (SMO-M16 این را سنجید: `/api/chat/transcribe` ⇒ ۴۰۴). هر کارت رابطی اول `free -m` می‌زند: `available` ≥ **۱۵۰۰MB** ⇒ پنل خودش را با `cd apps/smart-org && node_modules/.bin/next dev -p 3029 -H 127.0.0.1` بالا می‌آورد (۳۰۲۹ سنجیده شد: در `docker-compose.dev.yml` نیست و LISTEN ندارد)؛ کمتر ⇒ موارد مرورگری را «نسنجیده، RAM=<عدد>MB» گزارش می‌کند و بقیه‌ی موارد را با `curl` می‌زند. **عدد RAM همیشه در گزارش می‌آید.** (سنجش ۱۴۰۵/۰۸/۰۴ موقع نوشتن این pack: `available` = ۷۰۷۱MB.)

### سنجیده‌های این طراحی (نه فرض)

| چه چیزی | نتیجه |
|---|---|
| `claude respawn` | **وجود دارد** — `claude respawn <id>\|--all`، «Restart a background session … so it picks up the current Claude binary». مسیر پیش‌فرض wake روی همان حساب، طبق `~/.claude/CLAUDE.md` |
| `--bg --resume` روی سشن **زنده** | `claude --help`: «continues that session in the background under the same ID, **or starts a copy and says so when the session is already running**» ⇒ قاعده‌ی 🔴ی کارت ۴۷: `working` یا `pid` ⇒ `409`، هرگز resume |
| `respawnFlags` ی واقعی | `["--permission-mode","bypassPermissions","-n","<نام>","--remote-control","--model","opus"]` — ⚠️ `--remote-control` **بی مقدار** و بلافاصله `--model`. عیناً کپی، هرگز بازسازی |
| حجم فهرست سشن | ایستگاه `zeynali`: **۷۱ سشن** — ۴۰ `done`، ۲۳ `stopped`، ۵ `blocked`، ۳ `working`. ⇒ فیلتر «سشن‌های پایان‌یافته» پیش‌فرض خاموش، وگرنه ریل ۸۹٪ نویز است |
| `ConsoleAuditLog.verb` | `String` آزاد (نه enum) ⇒ `'WAKE'` **بی مهاجرت** می‌نشیند |
| کلاس `spawn` ی unlock | از قبل در `lib/console/auth/token.ts:12` و `services/session-console/lib/unlock-token.js:28` هست ⇒ کارت ۴۷/۴۸ کلاس تازه تعریف نمی‌کنند |
| وابستگی‌های workspace | `@atlas/ui`، `@atlas/persian-date`، `@tanstack/react-query` همه در `apps/smart-org/package.json` هستند ⇒ **هیچ کارتی وابستگی تازه لازم ندارد** و هیچ‌کدام `package.json` را لمس نمی‌کند |
| اولیه‌های منوی فیلتر | `DropdownMenuSub/SubTrigger/SubContent/RadioGroup/RadioItem` + `ScrollArea` + `Input` همه از `@atlas/ui` صادر می‌شوند (`packages/core/ui/index.ts`) |
| گیت حافظه | الگوی آماده: `services/transcriber/server.js:215-222` (`MemAvailable` از `/proc/meminfo`). عدد آستانه را کارت ۴۷ **می‌سنجد**، نه حدس می‌زند |

### Agent choice — one line each

| # | agent | چرا |
|---|---|---|
| ۴۵ | `impl-metronic` | «منوی Claude را عیناً بساز» مکانیکی **به‌نظر می‌رسد** و نیست: هر یک از پنج گروه‌بندی برای دو نوع ردیفِ ناهم‌جنس (گفتگو بی `cwd`) یک قضاوت جدا می‌خواهد، و مرجع بالادست Metronic یک منوی زبان است نه یک ریل. دقیقاً درس فاز ۱۶ ی `PROMPTS.md` §۲ |
| ۴۷ | `impl-build` | فعلی که پروسه spawn می‌کند روی یک LXC بی swap، با گیت حافظه‌ای که عددش **اندازه‌گیری** است، و یک حالت شکستِ گران: یک resume ی اشتباه تاریخچه‌ی یک مدیر را دوشاخه می‌کند |
| ۴۶ | `impl-feature` | ریل از ۴۵ هست و `SessionDetail` از ۲۸/۴۰؛ این کارت دو پنل را جابه‌جا و یک صفحه را به redirect تبدیل می‌کند — دنبال‌کردن الگوی موجود، نه تصمیم تازه |
| ۴۹ | `impl-build` | مهاجرت Prisma + یک شاخه‌ی تازه در مسیری که امروز صورت‌حساب می‌سازد؛ اشتباه این‌جا یعنی یا دوبار شارژ یا پیامِ سعید به سشن اشتباه. به‌علاوه‌ی چرخه‌ی عمر SSE و «هرگز `STREAMING` نماند» |
| ۴۸ | `impl-build` | مسیر نوشتن پشت step-up + nonce + ممیزی، و جدول ترجمه‌ی خطایی که یکی از سطرهایش («حافظه کافی نیست، دو عدد») خواسته‌ی صریح سعید است. گیت امنیتی ⇒ تیر build |
| ۵۰ | `impl-feature` | هر سه الگو (دیالوگ `_actions`، حلقه‌ی `parseSseEvents`، ردیف ریل) از قبل در مخزن‌اند؛ کار، وفادارانه دنبال‌کردنشان است |

### تصمیم‌هایی که من (معمار) داخل پاکت خواسته‌ی سعید گرفتم

| # | تصمیم | چرا |
|---|---|---|
| ۱ | **کارگاه یکپارچه `/dashboard/chat` است، نه یک مسیر سوم.** `/dashboard/console` می‌ماند ولی فقط برای **ثبت دستگاه** و redirect | «یک ریل» یعنی یک صفحه. ساختن `/dashboard/workspace` ی تازه یعنی سه مسیر و سه bookmark ی شکسته. حذف کامل `/dashboard/console` هم ممکن نیست: جریان `DeviceEnrollCard` تنها راه pin‌کردن دستگاه است و بی آن بخش سشن‌ها برای همیشه پنهان می‌ماند |
| ۲ | **wake فقط برمی‌گرداند؛ پرامپت نمی‌فرستد** | فرستادن پیام از قبل فعل `message` ی کارت ۳۰ است. یک فعل که دو کار کند، دو مسیر مجوز و دو سطل سهمیه می‌خواهد. کارت ۴۹ همین دو را **پشت‌سرهم** صدا می‌زند و همان نتیجه را بی فعل تازه می‌دهد |
| ۳ | **wake تأیید `console.successor.approve` لازم ندارد** (برخلاف جانشین) | A3 ی سعید درباره‌ی **ساختن زنجیره/سشن تازه** است. wake همان سشن با همان شناسه را برمی‌گرداند؛ چیزی ساخته نمی‌شود. کلاس unlock همچنان `spawn` است چون پروسه spawn می‌شود |
| ۴ | **گفتگوی چسبیده از درگاه رد نمی‌شود** ⇒ بی `UsageRecord`، بی توکن، بی قیمت | پیام از راه `session-console` به یک سشن Claude Code ی موجود می‌رود؛ شمردنش در درگاه یعنی یک مصرفِ ساختگی. در عوض سطل‌های کارت ۳۰ (۶/دقیقه، ۲۰/روز) خرج می‌شوند — همان فعل، همان سهمیه |
| ۵ | **«New section» و «View all» ی اسکرین‌شات ساخته نمی‌شوند** | در Claude Code به سازماندهی سشن‌های شخصی مربوط‌اند و این‌جا معادلی ندارند. نبودنشان بهتر از یک دکمه‌ی بی‌کار است |
| ۶ | **سقف wake: ۲ در دقیقه، ۵ در روز به‌ازای کاربر** | wake سهمیه‌ی اشتراک خود سعید را خرج می‌کند. ۱۴۰۵/۰۷/۱۸ سه کارگر هم‌زمان با ۴۲۹ مردند؛ بیدارکردن ۱۰ سشن پشت‌هم همان شکل است |

### چیزی که این شش کارت **نمی‌سازد**

- **جواب‌دادن به سشن `blocked`** (AskUserQuestion / prompt مجوز). `DESIGN.md` §۶ سنجیده: تنها راهش `claude attach` است که PTY + شبیه‌ساز ترمینال سمت سرور می‌خواهد. wake یک سشن `blocked` را **برمی‌گرداند** ولی به سؤالش جواب نمی‌دهد. ⇒ سؤال باز ۸ پایین.
- هیچ تغییری در `aatilis_ops` · هیچ `systemd`/`nft`/پورت‌گارد (کار «مدیر — سرور دفتر») · هیچ `claude rm` · هیچ زنجیره‌ی تازه · هیچ کلاس unlock تازه · هیچ وابستگی تازه در `package.json` · هیچ تغییری در `docker-compose.dev.yml`.

### Open questions — cards ۴۵–۵۰

| # | question | where it blocks |
|---|---|---|
| ۸ | 🔴 **شرط پذیرش «پنل جای claude.ai/code را می‌گیرد» شامل «به سؤال یک سشن `blocked` جواب بده» هست یا نه؟** امروز ۵ سشن از ۷۱ روی `zeynali` در حالت `blocked`اند و v1 کنسول (طبق `DESIGN.md` §۶) نمی‌تواند جوابشان دهد — wake فقط برشان می‌گرداند. اگر شرط پذیرش است، کارت «۳۰-ب» (PTY + `claude attach`) لازم است و **اندازه‌اش از هر شش کارت این موج بزرگ‌تر است** | شرط پذیرش کل خواسته‌ی امروز سعید. هیچ‌کدام از ۴۵–۵۰ بلاک نیست و همه بی جواب این سؤال دیسپچ می‌شوند |
| ۹ | پنل روی ۳۰۱۹ از کلون `/srv` اجرا می‌شود و عقب است (SMO-M16). sync ی آن کار CORE است — ولی **تا وقتی sync نشود، سعید نتیجه‌ی این شش کارت را روی ۳۰۱۹ نمی‌بیند** | نمایش به سعید، نه ساخت. هر کارت روی ۳۰۲۹ ی خودش می‌سنجد |

### تصمیم‌های سعید پس از دیدن ۴۵ روی ۳۰۱۹ (۱۴۰۵/۰۸/۰۵، ثبت SMO-M18)

مرجع تصویری (حالا در مخزن): [`claude-code-layout.png`](../../features/session-console/ref/claude-code-layout.png) · [`claude-code-filter-menu.png`](../../features/session-console/ref/claude-code-filter-menu.png).

| # | نقل / تصمیم | اثر |
|---|---|---|
| ۱۰ | «روی هردو آدرس باید همینطور بشه، حتی مد نظرم هست یکپارچه بشه این دو آدرس … نمی‌خوام مثل کلود یک تب chat و یک تب code داشته باشم، همه کارها در محیطی شبیه code باشه» | یک کارگاه تمام‌صفحه به سبک Claude Code: ریل (بالایش «جدید» و پیوندهای پنل، زیرش فهرست با منوی فیلتر) · رشته‌ی وسط با composer · پنل کناری (محیط/کانتکست/تغییرات). منوی اصلی Metronic در این صفحه **جای ریل را می‌دهد**. `/dashboard/console` جز ثبت دستگاه فقط redirect (۴۶ همین را دارد). ⇒ کارت(های) ۵۱+ پس از موج C |
| ۱۱ | ریل: **یک فهرست**، نه دو بخش (جایگزین بند «بخش‌ها ادغام نمی‌شوند» ی کارت ۴۵) | گفتگو یک نوع سشن است؛ نوع = برچسب ردیف + «نمایش»/«گروه‌بندی». گیت دیده‌شدن سشن‌ها (OWNER/PlatformAdmin + دستگاه pin) عوض نمی‌شود |
| ۱۲ | «گفتگوی جدید باید مدیر جدید بسازد و از بین مدیرهای تعریف شده سازمان یکی را بالا بیاورد … قبلش چک کنه مدیر نیمه کاره‌ای در اون موضوع نباشه، اگر بود اون را بالا بیاره که ادامه بده، اگر هم مدیرها بسته شده‌اند و تحویل دادند که مدیر جدید با کد جدید بگیره و ادامه بده، تمام این فرایندها توسط مدیر بهینه‌سازی داره json ی میشه» | دکمه‌ی «جدید» = انتخاب نقش از فهرست مدیرهای سازمان ⇒ (الف) مدیر زنده/نیمه‌کاره‌ی همان موضوع ⇒ همان (wake ی ۴۷)؛ (ب) همه بسته و تحویل‌شده ⇒ نوبت تازه با کد بعدی دفتر. منبع = JSON ی نقش‌ها که «مدیر بهینه‌سازی» می‌سازد. این تصمیم سعید، محدودیت A3 (زنجیره‌ی تازه فقط خودم) را برای همین دکمه و فقط برای کاربرِ دارای گیت کنسول باز می‌کند. ⇒ معمار پس از موج C |
| ۱۳ | «پس از هر سشن مستندات نوشته بشه در فایل‌ها و همه چیز نسخه داشته باشه» — **بعد از ۴۵–۵۰ طراحی شود** | ساخته نمی‌شود تا طراحی و تأیید |
