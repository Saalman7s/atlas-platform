# Repository Guidelines

> **For token-efficient workflows, see `docs/core/AGENT_EFFICIENCY.md`**

## نقشه‌ی اسناد موضوعی — فایل موضوعی | کی بخوانی‌اش

| فایل موضوعی | کی بخوانی‌اش |
|---|---|
| `docs/core/agents-md/ETEBAR_CONVENTIONS.md` | هر کارت روی `apps/etebar` |
| `docs/core/docker/DOCKER_BUILD_CHECKLIST.md` | کارت‌هایی که `docker/`، `turbo prune` یا رجیستری npm را لمس می‌کنند |
| `docs/core/AGENT_TEMPLATE.md` | هر کار UI با Metronic (مرجع فعلی، نه نسخه‌ی قدیمی در ETEBAR_CONVENTIONS.md) |
| `docs/core/playbook/NEW_APP.md` | ساخت اپ تازه یا ورود پروژه‌ی موجود |
| `docs/aatilis-panel/CONSOLIDATION_BRIEF.md` | کار روی `aatilis-panel`/`onboarding-uzify` |
| `docs/core/DATABASE_MIGRATIONS.md` | هر migration واقعی روی Prisma |
| `docs/core/AGENT_EFFICIENCY.md` | شروع هر کار — جریان کم‌مصرف توکن |

## Project Structure

This is a **pnpm monorepo** managed with `pnpm workspaces`.

```
atlas-platform/
├── apps/
│   ├── etebar/          # Next.js 16 – deduction management system (auth reference)
│   ├── mizban/          # Next.js 16 – event/venue management (multi-tenant / app-skeleton reference)
│   ├── bazaar/          # Next.js 16 – multi-tenant POS / sales (newest app; full 16-phase build)
│   ├── kalapix/         # Next.js 16 – product-image dashboard (thin proxy over kalapix-api — NOT a copy reference)
│   ├── vakil-yar/       # Next.js 16 – law-office platform (contracted, sprint 1)
│   ├── aatilis-panel/   # Next.js – WordPress hosting panel
│   ├── onboarding-uzify/# Next.js – signup funnel for uzify.ir (⚠ not an architecture reference — see note)
│   ├── ai-print/        # Next.js – AI print frontend
│   └── payroll/         # Next.js – payroll slip app (in development)
├── services/
│   ├── ai-print-api/    # NestJS 11 – AI print backend API
│   ├── kalapix-api/     # NestJS 11 – KalaPix API + BullMQ queues
│   └── kalapix-worker/  # BullMQ worker + Playwright (separate image)
├── packages/
│   ├── core/            # Shared packages: auth, config, database, types, ui, s3, wp, persian-date/text, print, jobs, images, crypto, scraper, woocommerce, sms, …
│   ├── ai-print/        # AI-specific packages: core, ai-providers, image-pipeline, prompt-engine
│   └── aatilis/         # Aatilis-specific packages: aapanel, iranserver, zibal, …
├── plugins/
│   └── ai-print-wp/     # WordPress PHP plugin
├── scripts/             # Bash utility scripts (backup, restore, cron)
├── docs/                # Project documentation per app
│   ├── core/            # Shared docs — start at docs/core/INDEX.md
│   │   └── playbook/    # How to create a new app (or migrate an existing project in)
│   ├── bazaar/          # Most complete worked example of the app-creation process
│   ├── etebar/          # Etebar app documentation
│   └── vakil-yar/       # Vakil-Yar docs — start at docs/vakil-yar/INDEX.md
└── vendor/metronic/     # Vendored Metronic UI theme (do not edit)
```

> ⚠️ **`onboarding-uzify` is not a model to copy** — `aatilis-panel` and it are two
> halves of one product (`apps/aatilis-panel/middleware.ts:7` hardcodes
> `https://uzify.ir`; `:16` opens 3 private panel routes to it over CORS). Saeed
> called that split his «اولین خطا» (1405/07/18 / 2026-10-10); it's being undone,
> see `docs/aatilis-panel/CONSOLIDATION_BRIEF.md`. Still the only app with a public,
> unauthenticated root, so it's a fine reference for **Next SEO mechanics**
> (`metadata`, `sitemap.ts`, `robots.ts`, RTL) — **not** a precedent for "a separate
> public app" (session `CORE-M4` misread it that way and proposed the wrong
> architecture twice before correction). New customer-facing surfaces become
> **tenants of an existing app**, not new apps.

**Creating a new app (or bringing an existing project into the monorepo):** start at
`docs/core/playbook/NEW_APP.md`. It carries the process, the monorepo touchpoint
checklist, the prompt/model guidance for parallel sessions, and the operational
traps — do not improvise a new app layout.

- Shared Prisma schemas live under `packages/core/database/prisma/`.
- **Canonical Prisma schemas** are in `packages/core/database/prisma/<app>/schema.prisma`. The `apps/<app>/prisma/schema.prisma` files are secondary copies used only for local `prisma studio` or direct CLI access — **always edit the canonical schema**, not the app-local copy.
- **Prisma is v7** (not v6 — see "Prisma 7 conventions" below). The `datasource` block in every schema.prisma has **no `url`** — do not add one back. Connection URLs live in `packages/core/database/prisma.config.<app>.ts` (and `services/ai-print-api/prisma.config.ts`), and every generate/migrate command needs `--config` instead of `--schema`.
- Environment config follows `.env.example` files at each level; never commit `.env.local` or `.env.production`.

## Build, Test & Dev Commands

All commands run from the **repo root** with `pnpm`.

| Command | Description |
|---|---|
| `pnpm dev:etebar` | Start Etebar Next.js dev server |
| `pnpm dev:payroll` | Start Payroll Next.js dev server |
| `pnpm dev:ai-print` | Start AI Print Next.js dev server |
| `pnpm dev:ai-print-api` | Start AI Print API (NestJS) in watch mode |
| `pnpm build` | Build all workspace packages |
| `pnpm lint` | Run ESLint across all workspaces |
| `pnpm typecheck` | Run TypeScript checks across all workspaces |
| `pnpm docker:up` | Start **all 18** services — avoid on the laptop, see "Bring up ONLY your app's stack" below |
| `pnpm docker:down` | Stop all Docker services |
| `pnpm docker:logs` | Tail Docker Compose logs |

**Database seeding:**
```bash
pnpm --filter @atlas/etebar db:seed
```

**Prisma generate & push (run from repo root):**
```bash
# Regenerate Prisma client after schema changes
pnpm --filter @atlas/database db:generate:etebar
pnpm --filter @atlas/database db:generate:payroll
pnpm --filter @atlas/database db:generate:ai-print
pnpm --filter @atlas/database db:generate:all   # all at once

# Push schema to dev DB (no migration file)
pnpm --filter @atlas/database db:push:etebar
pnpm --filter @atlas/database db:push:payroll

# Create a named migration
pnpm --filter @atlas/database db:migrate:etebar <migration-name>
```

**NestJS API tests:**
```bash
pnpm --filter @atlas/ai-print-api test         # unit tests
pnpm --filter @atlas/ai-print-api test:cov     # with coverage
pnpm --filter @atlas/ai-print-api test:e2e     # end-to-end
```

**Prerequisites:** Node.js ≥ 22, pnpm ≥ 9, Docker & Docker Compose.
Copy `.env.example` → `.env.local` in each app/service before running locally.

## Coding Style & Conventions

- **Language:** TypeScript with `strict: true` for all apps and services.
- **Indentation:** 2 spaces; no tabs.
- **Imports:** Use path aliases — `@/*` for app-local files, `@atlas/*` for shared core packages, `@aipp/*` for AI-print packages.
- **Shared packages must not import app-local aliases** (`@/*`). Packages under `packages/` are used by multiple apps; use only relative imports or self-contained utilities (e.g. inline `cn` with `clsx` + `tailwind-merge` instead of importing from `@/lib/utils`).
- **Formatting:** The NestJS service uses Prettier. Run `pnpm --filter @atlas/ai-print-api format` to format API source.
- **Linting:** `next lint` for Next.js apps; `eslint` for NestJS. All lint errors must be resolved before a PR.
- **Naming:**
  - Files & directories: `kebab-case`
  - React components: `PascalCase`
  - Variables & functions: `camelCase`
  - NestJS classes (modules, services, controllers): `PascalCase`, one class per file

## Testing Guidelines

- **Next.js apps:** No test suite is currently configured. If adding tests, co-locate them with the component (`*.test.tsx`).
- **NestJS API (`services/ai-print-api`):** Jest is the test runner.
  - Unit tests: `*.spec.ts` files co-located with source in `src/`
  - E2E tests: `test/` directory with `jest-e2e.json` config
  - Name tests descriptively: `describe('ClassName', () => { it('should ...') })`
  - Run `test:cov` to verify coverage before merging

## Commit & Pull Request Guidelines

Use **Conventional Commits** format — enforced by the project's Git history:

```
<type>(<scope>): <short description>
```

- **Types:** `feat` | `fix` | `refactor` | `docs` | `chore` | `ci`
- **Scope:** affected app or package (e.g., `etebar`, `ai-print-api`, `auth`, `prod`)

Examples:
- `feat(ci): add Gitea Actions deploy workflow`
- `fix(auth): centralize auth config with createAuthOptions factory`
- `docs: rewrite FINAL_MVP_PLAN with actual deployment tasks`

**PR checklist:**
- Title follows conventional commit format
- Brief description of what changed and why
- Link related issues
- `pnpm lint` and `pnpm typecheck` pass
- Database changes include migration files

## Environment & Configuration

- Each app/service reads its own `.env.*` file. See the relevant `.env.example` for required variables.
- `NEXTAUTH_SECRET` and API keys must be ≥ 32 characters and must never be committed.
- Docker-based development uses PostgreSQL and Redis; see `docker-compose.dev.yml` at the root or per-app level.

## Docker & Production

Compose projects are isolated (own `name:`, network, container suffix) so dev and
prod never collide:

| Compose file | Project | Suffix | Network |
|---|---|---|---|
| `docker-compose.dev.yml` | `atlas-dev` | `-dev` | `atlas-dev-network` |
| `docker-compose.prod.yml` | `atlas-prod` | `-prod` | `atlas-prod-network` |

```bash
docker compose up -d                                                        # dev
docker compose -f docker-compose.prod.yml --env-file .env.production up -d  # prod
```

### Never `docker compose up -d` with no args — bring up only your app's stack

Laptop, not a server: all 18 dev services at once can OOM it mid-build.
`depends_on` in `docker-compose.dev.yml` pulls in the whole chain for you:

```bash
docker compose -f docker-compose.dev.yml up -d vakil-yar   # vakil-yar + core + db only
```

**Dependency closure:** `onboarding-uzify`→core · `ai-print`/`mizban`/`vakil-yar`→core,db ·
`ai-print-api`/`kalapix-api`/`kalapix-worker`→core,db,redis · `kalapix`/`bazaar`→+kalapix-api ·
`etebar`/`payroll`/`aatilis-panel`→core,db,redis,minio · `wordpress`→wordpress-db.
Never start `core`/`db`/`redis`/`minio`/`wordpress-db` explicitly — let `depends_on` do it.

**Always-on:** `bazaar` stays up (not yet in prod). `kalapix` lost this exception
1405/07/07 (2026-09-29) — moving to prod, and the old rule keeping its stack up was
Saeed's but had expired. Stop everything else when done:
`docker compose -f docker-compose.dev.yml stop <app>` (keeps volumes/data). Keep
**at most 3 apps** running at once — need a fourth, stop one first.

> Host-level tooling (`dev_stack.py`), Dockerfiles, image naming, npm/Nexus registry
> mechanics, BuildKit cache mounts, the `pnpm-workspace.yaml` sanity check, and the
> Prisma binary-engines note all moved to `docs/core/docker/DOCKER_BUILD_CHECKLIST.md`
> (1405/08/05, EXC-M2 card A2) — read it before touching the build pipeline,
> `docker-bake.hcl`, or anything registry/cache-related.

**Prisma 7 conventions (all apps + services/ai-print-api, since 2026-07-10):**
- Every app's Prisma client is instantiated with a driver adapter — `new PrismaClient({ adapter: new PrismaPg({ connectionString: ... }) })` — not a bare `datasources.url`. Follow this pattern in `lib/db.ts` (or NestJS's `PrismaService`) for any new app; don't fall back to the old Prisma 6 constructor shape.
- `prisma generate`/`migrate deploy`/`migrate status`/`migrate resolve` all take `--config prisma.config.<app>.ts`, never `--schema`. The config file's `datasource.url` uses a build-safe fallback (`process.env.X_DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build'`), not the strict `env()` helper from `prisma/config` — Prisma 7's `env()` throws at config-load time if the var is unset, which breaks `prisma generate` during the Docker build (no real DB URL exists at build time, only at container runtime).
- `docker/prod/Dockerfile`'s Prisma CLI/adapter runtime closure is produced with `pnpm --filter=@atlas/database deploy --prod /prisma-runtime` — do NOT hand-flatten individual `@prisma/*` packages with `cp -rL` again; Prisma 7's CLI dependency tree is much deeper than 6.x (`@prisma/dev`, `@prisma/studio-core` are now hard deps, and packages like `@prisma/engines`/`@prisma/adapter-pg` resolve siblings from their own pnpm virtual-store instance, not nested in their own folder) and manual flattening reliably breaks. `pnpm deploy` is the supported mechanism for this under `node-linker=isolated`.
- Each Next.js app's `next.config.ts` has `outputFileTracingIncludes` forcing in its own generated `@prisma/<app>-client` — Next's file tracer does not reliably discover it on its own (verified: it's outside the app's own directory tree). `@prisma/adapter-pg`/`@prisma/client-runtime-utils` are deliberately NOT listed there — they're covered by the `pnpm deploy` step above; adding them to `outputFileTracingIncludes` too causes a Docker `COPY` conflict (file/directory mismatch) between Next's partial trace and the deploy's copy.
- **Version policy:** `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `@prisma/client-runtime-utils`, `next`, and `eslint-config-next` are pinned to `"*"` (unbounded) in every package.json that declares them — by explicit user request, so the project always tracks the latest version, including future majors, without manual re-pinning. Run `pnpm update --latest <pkg...>` (scoped to just these packages, not the whole repo) when you want the lockfile to actually pick up a newer version — `"*"` alone doesn't auto-bump an existing lockfile.

**New migrations:** Before starting the production container for the first time on a fresh database:
1. If the database schema already exists but has no `_prisma_migrations` table, baseline all migrations manually (insert rows into `_prisma_migrations` with the correct checksums).
2. For a truly empty database, `prisma migrate deploy` in the entrypoint handles it automatically.

**Redis auth:** The production Redis requires `REDIS_PASSWORD`. All BullMQ queue connections and the health check must pass `password: process.env['REDIS_PASSWORD'] || undefined` in their connection config.

## Etebar App — Key Conventions

Moved to `docs/core/agents-md/ETEBAR_CONVENTIONS.md` (1405/08/05, EXC-M2 card A2) —
Metronic hard rules, Jalali-date gotchas, Prisma workflow, app structure, auth,
troubleshooting. Read it before any Etebar task.
