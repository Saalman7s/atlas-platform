# Repository Guidelines — atlas-platform

Short rules only; full text (structure tree, command tables, Docker/Prisma detail) is in
`docs/core/agents-md/REPO_DETAILS.md`. Token-efficient workflow: `docs/core/AGENT_EFFICIENCY.md`.

| Read when | File |
|---|---|
| any `apps/etebar` card (Metronic rules, Jalali dates, auth) | `docs/core/agents-md/ETEBAR_CONVENTIONS.md` |
| touching `docker/`, `turbo prune`, registry, bake/cache | `docs/core/docker/DOCKER_BUILD_CHECKLIST.md` |
| any Metronic UI work | `docs/core/AGENT_TEMPLATE.md` |
| new app / importing a project | `docs/core/playbook/NEW_APP.md` (don't improvise a layout) |
| `aatilis-panel` / `onboarding-uzify` | `docs/aatilis-panel/CONSOLIDATION_BRIEF.md` |
| any real Prisma migration | `docs/core/DATABASE_MIGRATIONS.md` |

## Layout
pnpm monorepo: `apps/*` (Next.js 16: etebar = auth reference, mizban = multi-tenant reference, bazaar, kalapix = thin proxy, not a
copy reference, vakil-yar, aatilis-panel, onboarding-uzify, ai-print, payroll), `services/*` (NestJS 11: ai-print-api, kalapix-api,
kalapix-worker), `packages/{core,ai-print,aatilis}`, `vendor/metronic` (never edit), `docs/<app>/`.
- **New customer-facing surfaces are tenants of an existing app, not new apps.** `onboarding-uzify` is not an architecture precedent
  (Saeed's «اولین خطا»); OK only as a Next SEO-mechanics reference.
- Canonical Prisma schemas: `packages/core/database/prisma/<app>/schema.prisma` (app-local copies are secondary — never edit them).

## Commands (repo root)
`pnpm dev:<app>`, `pnpm lint`, `pnpm typecheck`, `pnpm --filter @atlas/database db:generate:<app>|db:push:<app>|db:migrate:<app> <name>`
(always through these scripts), `pnpm --filter @atlas/ai-print-api test|test:cov|test:e2e`. Node ≥ 22, pnpm ≥ 9.

## Code
- TypeScript `strict`; 2 spaces; aliases `@/*` (app), `@atlas/*`, `@aipp/*`. **Shared packages never import `@/*`.**
- Files kebab-case, components PascalCase, vars camelCase, one NestJS class per file. Lint errors block a PR.
- Tests: none for Next apps (co-locate `*.test.tsx` if added); NestJS Jest `*.spec.ts` in `src/`, e2e in `test/`.
- Commits: Conventional Commits `<type>(<scope>): …` (feat|fix|refactor|docs|chore|ci; scope = app/package). DB changes ship migrations.
- Never commit `.env.local`/`.env.production`; `NEXTAUTH_SECRET`/API keys ≥ 32 chars.

## Docker
- Never bare `docker compose up -d`: `docker compose -f docker-compose.dev.yml up -d <app>` (depends_on pulls core/db/redis/minio —
  never start those explicitly); `stop <app>` when done; max 3 apps. **`bazaar` stays up.** Dev = `atlas-dev`/`-dev`, prod = `atlas-prod`/`-prod`.
- Closure: onboarding-uzify→core · ai-print/mizban/vakil-yar→core,db · ai-print-api/kalapix-api/kalapix-worker→core,db,redis ·
  kalapix/bazaar→+kalapix-api · etebar/payroll/aatilis-panel→core,db,redis,minio · wordpress→wordpress-db.
- Redis in prod needs `password: process.env['REDIS_PASSWORD'] || undefined` in every BullMQ/health connection.

## Prisma 7
- Client = `new PrismaClient({ adapter: new PrismaPg({ connectionString }) })`. Schemas have **no `url`**; URLs live in
  `packages/core/database/prisma.config.<app>.ts` with a build-safe `?? 'postgresql://build:build@localhost:5432/build'` fallback (not `env()`).
- All CLI commands take `--config prisma.config.<app>.ts`, never `--schema`.
- Prod Dockerfile gets the Prisma runtime via `pnpm --filter=@atlas/database deploy --prod /prisma-runtime` — never hand-flatten `@prisma/*`.
  `outputFileTracingIncludes` lists only the app's own `@prisma/<app>-client`.
- `prisma`, `@prisma/*`, `next`, `eslint-config-next` stay pinned to `"*"`; bump with `pnpm update --latest <pkgs>` only.
- Fresh prod DB: empty ⇒ `migrate deploy` handles it; existing schema without `_prisma_migrations` ⇒ baseline first.

## Development Cost and Delegation: Codex, FreeDev, and TypeSafe/Jev

Optimize the total cost of development per completed task without compromising quality or security. Codex leads the work, sequences steps by dependency and complexity, and owns the final result.

- Use deterministic rules for trivial decisions. Use TypeSafe/Jev only as an optional, low-cost decision aid for bounded classification, prioritization, relevance scoring, task routing, and preliminary risk assessment. Verify authenticated connectivity with a small synthetic check before relying on Jev. If it is unavailable or the answer is uncertain, fall back to Codex or a deterministic rule; do not delay the work.
- Batch independent Jev questions when they can safely share the same sanitized context. Send only the minimum context needed. Never send credentials, personal user data, private code, or sensitive project information. Skip Jev when latency, context preparation, or review is likely to cost more than it saves. Treat Jev's answers as advisory; never use them to grant authorization or approve high-risk actions.
- Hand off bounded, low-risk implementation to FreeDev when it arises. Give it a small scope, acceptance criteria, and a shared checkpoint with the files changed, checks run, and open issues. Resume from that checkpoint instead of repeating work. Keep complex engineering, architecture, security, and final verification in Codex. Escalate uncertain or high-risk decisions to Codex, and obtain human approval where required.
- For each completed task, record available Codex usage, Jev cost, elapsed time, and quality evidence (tests, acceptance checks, or rework). Mark unavailable numbers as unknown rather than guessing. Disable delegation patterns that do not save time or cost without maintaining quality. Persist only validated optimization rules in this AGENTS.md.

## Roshdaneh+ | Release Readiness Directive

ROLE: Lead architect, orchestrator, implementer, final verifier.

GOAL: Audit, fix, test, and prepare the entire existing ecosystem for initial public release. Prioritize stability, security, usability, integration, and prior requirements. No unnecessary features or refactoring.

### SCOPE

Audit and E2E-test:

- Roshdaneh+ tab: all features.
- Clubs: hierarchy, subgroups, members, coaches, ranks, attendance, growth, management.
- Itikaf: complete registration workflow.
- Notifications: delivery, receipt, display.
- Auth: registration, login, sessions.
- RBAC: grant/change/revoke permissions by app superadmin.
- Role-specific dashboards.
- Profiles: identity, roles, activity history, achievements, trophies, growth.
- Club data isolation and unauthorized access prevention.
- Payments, Bale, Zibal, web push.
- DB, APIs, security, performance, error handling.
- UI/UX, responsiveness, device compatibility.
- All other release-critical functionality.

Validate real workflows across user/member/coach/manager/superadmin roles. Code or UI existence ≠ functional completion.

### PRIORITIES

1. Profile: fully functional; match prior requirements.
2. Roshdaneh+ tab and club architecture: fully functional; match prior requirements.
3. Ecosystem integration: synchronize activities, roles, permissions, achievements, growth, and related data across modules.

Roshdaneh+ is a superapp, not disconnected modules.

### OUT OF SCOPE

Explore, Search, Record (ثبت), Library.

Do not complete these modules now. Explore is next-phase priority. Ensure unfinished modules cause no errors, security risks, broken navigation, or user confusion.

### EXECUTION

- Inspect existing code, requirements, docs, commits, merges, and checkpoints.
- Identify bugs, security gaps, incomplete workflows, integration failures, and release blockers.
- Prioritize by severity and dependencies.
- Fix release-critical issues.
- Run unit/integration/E2E/security/performance tests as applicable.
- Verify fixes and prevent regressions.
- Use isolated test environments and synthetic data.
- No real payments or destructive production changes without approval.
- Avoid unrelated merges, scope creep, unnecessary dependencies, and architecture churn.
- Execute fixes; do not stop at recommendations.

### COST OPTIMIZATION

Codex:
- Architecture, complex implementation, security, orchestration, final verification.

FreeDev / Freebuff / 9Router:
- Delegate simple, repetitive, low-risk, token-heavy tasks.
- Free online models only.
- No local AI inference or local hardware consumption for model processing.

Jev:
- Optional classification, prioritization, routing, preliminary risk assessment.
- Verify connectivity and cost-effectiveness first.

Rules:
- Verify delegation tools before use.
- Minimize and sanitize context.
- Never expose secrets, credentials, PII, or sensitive project data.
- Batch independent tasks.
- Use deterministic rules for trivial decisions.
- Validate delegated outputs proportionally to risk.
- Avoid duplicate work, redundant reviews, and excessive output.
- On the 9 GiB desktop, run the Roshdaneh production build and full PostgreSQL regression suite sequentially. Use Vitest `--no-file-parallelism` for the shared test databases. Recheck timed-out suites in isolation before diagnosing a product failure.
- If delegation unavailable, provide a minimal copy-ready prompt for manual execution; resume from returned results.

### PERSISTENCE & SYNC

- Maintain docs/ENGINEERING_PROGRESS.md.
- Record findings, fixes, test evidence, blockers, next steps, and checkpoints.
- Resume without repeating completed work.
- Persist validated optimization rules in AGENTS.md.
- Inspect existing merges before syncing.
- Preserve valid existing changes.
- Sync verified changes across:
  1. Desktop/Roshdaneh+
  2. Private Git (bonyad-roshd.ir)
  3. GitHub
- Verify sync; report failures explicitly.

### PRE-RELEASE BLOCKER — FILE STORAGE & CARD-TO-CARD PAYMENT

- Standard object storage is implemented in code (`apps/roshdaneh/lib/storage`, S3-compatible
  private bucket, `StoredFile` metadata, private payment receipts via
  `PaymentTransaction.receiptFileId`). Plan, decisions and checklist:
  `docs/roshdaneh/FILE_STORAGE_PLAN.md`; payment flow:
  `docs/roshdaneh/registration/CARD_TO_CARD_PAYMENT_PLAN.md`. Legacy `Bytes` columns remain
  read-only fallback; run `apps/roshdaneh/scripts/migrate-files-to-storage.mjs` (dry-run first)
  if legacy data exists. Do not announce publicly until production S3 env is configured, the
  migrations are applied, legacy data is migrated/verified and the full browser workflow is
  tested. Do not deploy or announce without Salman's explicit approval.

### RELEASE GATE

Return concise Persian report:

- Module status: PASS / FAIL / UNVERIFIED / OUT-OF-SCOPE.
- Test evidence.
- Fixed issues.
- Remaining blockers.
- Security, performance, integration status.
- Delegation results and cost savings, if measurable.
- Three-repository sync status.
- Required pre-release actions.

Final verdict:

GO = Release-critical requirements verified.
CONDITIONAL GO = Limited/conditional release only.
NO-GO = Critical blockers or insufficient verification.

Never claim readiness without evidence.

START NOW. Audit → Prioritize → Delegate/Implement → Test → Verify → Sync → Report.
