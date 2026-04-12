# Repository Guidelines

## Project Structure

This is a **pnpm monorepo** managed with `pnpm workspaces`.

```
atlas-platform/
├── apps/
│   ├── etebar/          # Next.js 16 – deduction management system
│   ├── ai-print/        # Next.js – AI print frontend
│   └── payroll/         # Next.js – payroll slip app (in development)
├── services/
│   └── ai-print-api/    # NestJS 11 – AI print backend API
├── packages/
│   ├── core/            # Shared packages: auth, config, database, types, ui, s3, wp
│   └── ai-print/        # AI-specific packages: core, ai-providers, image-pipeline, prompt-engine
├── plugins/
│   └── ai-print-wp/     # WordPress PHP plugin
├── scripts/             # Bash utility scripts (backup, restore, cron)
├── docs/                # Project documentation per app
└── vendor/metronic/     # Vendored Metronic UI theme (do not edit)
```

- Shared Prisma schemas live under `packages/core/database/prisma/`.
- **Canonical Prisma schemas** are in `packages/core/database/prisma/<app>/schema.prisma`. The `apps/<app>/prisma/schema.prisma` files are secondary copies used only for local `prisma studio` or direct CLI access — **always edit the canonical schema**, not the app-local copy.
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
| `pnpm docker:up` | Start all services via Docker Compose |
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

**Prerequisites:** Node.js ≥ 18, pnpm ≥ 8, Docker & Docker Compose.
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

**Compose projects are isolated** — each has a top-level `name:` so their networks, volumes, and container names never collide:

| Compose file | Project name | Container suffix | Network |
|---|---|---|---|
| `docker-compose.dev.yml` | `atlas-dev` | `-dev` | `atlas-dev-network` |
| `docker-compose.prod.yml` | `atlas-prod` | `-prod` | `atlas-prod-network` |

Both can run simultaneously on the same machine.

```bash
# Dev (default)
docker compose up -d

# Production (always pass --env-file)
docker compose -f docker-compose.prod.yml --env-file .env.production up -d
```

**Dockerfiles:**
- `docker/prod/Dockerfile` — Next.js apps (etebar, ai-print, payroll)
- `docker/prod/Dockerfile.api` — NestJS ai-print-api service
- `docker/core/Dockerfile` — Shared dev base image (`atlas-core:dev`)

**Production image naming** follows the standard OCI registry format for push to the private registry:
```
registry.aatilis.ir/atlas/<service>:latest
# e.g. registry.aatilis.ir/atlas/ai-print-api:latest
#      registry.aatilis.ir/atlas/etebar:latest
```
Push with: `docker compose -f docker-compose.prod.yml --env-file .env.production push`

**Registry & npm mirror:** Base images use `docker.arvancloud.ir/` and npm traffic goes through `https://hub.megan.ir/npm/`. Configured in `.npmrc` and Dockerfiles — do not change without coordinating with the infra team.

**Prisma engines:** Binary engines are not downloaded at build time. The pre-downloaded binaries live in `.prisma-engines/` and are COPY'd into images at build time. Both `schema-engine` (for `migrate deploy`) and `libquery_engine` (for runtime queries) are needed.

**Workspace packages in Docker:** `@aipp/*` and `@atlas/*` packages are pnpm workspace symlinks. In production images, they are copied as full directories into `node_modules/` — not as symlinks — because symlink targets don't exist in the runner stage.

**New migrations:** Before starting the production container for the first time on a fresh database:
1. If the database schema already exists but has no `_prisma_migrations` table, baseline all migrations manually (insert rows into `_prisma_migrations` with the correct checksums).
2. For a truly empty database, `prisma migrate deploy` in the entrypoint handles it automatically.

**Redis auth:** The production Redis requires `REDIS_PASSWORD`. All BullMQ queue connections and the health check must pass `password: process.env['REDIS_PASSWORD'] || undefined` in their connection config.

## Etebar App — Key Conventions

**UI components (Metronic):**
- All UI must use the vendored Metronic theme at `vendor/metronic/`. Find the closest matching page/component in Metronic, copy its structure exactly, and only replace content — do not remove Metronic elements or invent new layouts.
- Metronic components already copied into the project live in `apps/etebar/components/`. If a needed component is missing, copy it verbatim from `vendor/metronic/components/`.
- Valid `Button` variants: `primary | mono | destructive | secondary | outline | dashed | ghost | dim | foreground | inverse`. There is no `success` or `warning` Button variant — use `secondary` or `outline` instead.
- `Badge` does have `success`, `warning`, `info` variants — safe to use.

**Persian / Jalali dates:**
- All dates shown to users must be Jalali (Shamsi). Use `@atlas/persian-date` package.
- Import: `import { toJalali, toJalaliDateTime } from '@atlas/persian-date'`
- For date pickers: `import { JalaliDatePicker } from '@/components/ui/jalali-date-picker'` (app-local re-export)
- Never use `toLocaleDateString('fa-IR')` or raw `new Date().toLocaleString` for display.

**Prisma schema workflow for etebar:**
1. Edit `packages/core/database/prisma/etebar/schema.prisma` (canonical source).
2. Also apply the same change to `apps/etebar/prisma/schema.prisma` (keep in sync).
3. Run `pnpm --filter @atlas/database db:generate:etebar` to regenerate the client.
4. For dev DB: run `pnpm --filter @atlas/database db:push:etebar` (requires `ETEBAR_DATABASE_URL` in env or the DB container running).
5. Typecheck with `cd apps/etebar && npx tsc --noEmit` to verify zero errors before committing.

**react-hook-form + zod resolver typing:**
- When a form has both create and edit schemas (different zod objects), always type `useForm<CreateValues>` with the create schema's resolver — don't pass a union type to `zodResolver`. Cast the edit submit handler separately if needed.
- Never use `register('field' as any)` — if a field isn't in the zod schema, add it there first.
