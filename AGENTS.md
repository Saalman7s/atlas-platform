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
