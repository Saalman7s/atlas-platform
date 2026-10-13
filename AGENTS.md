# Repository Guidelines

> **For token-efficient workflows, see `docs/core/AGENT_EFFICIENCY.md`**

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

> ⚠️ **`onboarding-uzify` is not a model to copy, and this line used to say it was.**
> It and `aatilis-panel` are two halves of one product: `apps/aatilis-panel/middleware.ts:7`
> hardcodes the origin `https://uzify.ir`, and `middleware.ts:16` opens three *private*
> panel routes to it over CORS. Saeed named that split his «اولین خطا» on 1405/07/18
> (2026-10-10) and it is being undone — `docs/aatilis-panel/CONSOLIDATION_BRIEF.md`.
> It is still the only app with a public, unauthenticated root, so it remains a fine
> reference for **Next SEO mechanics** (`metadata`, `sitemap.ts`, `robots.ts`, RTL).
> It is **not** a precedent for "a separate public app" — session `CORE-M4` read the old
> wording that way and proposed the wrong architecture twice before being corrected.
> New customer-facing surfaces become **tenants of an existing app**, not new apps.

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

### Bring up ONLY your app's stack — do not `docker compose up -d` with no arguments

This is a laptop, not a server. Bringing up all 18 dev services at once creates
enough memory pressure to kill the desktop session mid-build. **Start only the
services your task actually needs.** `depends_on` is fully declared in
`docker-compose.dev.yml`, so naming your app pulls in its whole chain
automatically:

```bash
# correct — brings up vakil-yar + core + db only
docker compose -f docker-compose.dev.yml up -d vakil-yar

# wrong on a laptop — brings up all 18 services
docker compose up -d
```

**Dependency closure per app** (what each one actually starts):

| App / service | Full chain started |
|---|---|
| `onboarding-uzify` | core |
| `ai-print` · `mizban` · `vakil-yar` | core, db |
| `ai-print-api` · `kalapix-api` · `kalapix-worker` | core, db, redis |
| `kalapix` · `bazaar` | core, db, redis, kalapix-api |
| `etebar` · `payroll` · `aatilis-panel` | core, db, redis, minio |
| `wordpress` | wordpress-db |

`core`, `db`, `redis`, `minio`, `wordpress-db` are infrastructure — never start
them explicitly, let `depends_on` do it.

**Always-on exception:** `bazaar` is in active use on dev until its production
environment is live. Leave it running; do not stop it to free memory.
**`kalapix` was removed from this exception on 1405/07/07 (2026-09-29)** — it is
moving to production and the rule keeping its dev stack up came from an expired
source (Saeed). Everything else is fair game to stop when you are done:

```bash
docker compose -f docker-compose.dev.yml stop <app>   # keeps volumes and data
```

Normal working set is **at most 3 apps at once**. If you need a fourth, stop one
first.

> Host-level tooling for this lives in the ops repo:
> `aatilis_ops/tools/dev-stack/dev_stack.py`. It reads this compose file's
> `depends_on` graph live, so it always matches the monorepo. The stack list is
> per-machine, in `~/.config/dev-stack.toml` — copy `dev-stack.toml.example` once:
>
> ```bash
> dev_stack.py status atlas          # per-app, with memory and always-on markers
> dev_stack.py only vakil-yar        # keep this app + its deps + always-on, stop the rest
> dev_stack.py up etebar payroll     # add apps
> dev_stack.py gc                    # stop infra nothing depends on any more
> ```
>
> It refuses to stop `kalapix`/`bazaar` or any service they depend on. Add
> `--dry-run` to any of these to see the plan without touching anything.
>
> ⚠️ **That refusal list is now out of date for `kalapix`** (see the exception
> above). The list is hard-coded in `dev_stack.py`, which lives in `aatilis_ops`
> — a different repo, so it is not this repo's to change. Until someone updates
> it there, the tool will still refuse to stop `kalapix`; that is the tool being
> stale, not a rule you have to honour.

**Dockerfiles:**
- `docker/prod/Dockerfile` — Next.js apps (etebar, payroll, ai-print, mizban, aatilis-panel), selected via `--build-arg APP_NAME=<app>`. Rewritten 2026-07-20 to use `turbo prune --docker` (same pattern as `Dockerfile.api` below) — each app installs/builds only its own real dependency closure, not the whole monorepo. aatilis-panel also needs `--build-arg PRISMA_APP=aatilis` (its Prisma schema dir is `packages/core/database/prisma/aatilis`, not `.../aatilis-panel`; every other app's schema dir matches `APP_NAME` exactly, so `PRISMA_APP` defaults to `APP_NAME`). See `docs/core/docker/DOCKER_BUILD_CHECKLIST.md` for the full rationale and what this did/didn't fix.
- `docker/prod/Dockerfile.api` — NestJS ai-print-api service (uses `turbo prune --docker`)
- `docker/core/Dockerfile` — Shared dev base image (`atlas-core:dev`)
- Builds are driven through `docker/docker-bake.hcl` + `scripts/deploy/turbo-build.sh <app|all>` (wraps `docker buildx bake`), not raw `docker build` — this is what sets per-target tags/build-args consistently. When editing `turbo-build.sh`'s tag handling, never use `--set "*.tags=..."`: the `*` wildcard applies to every target, so building `all` collapses every app's tags onto whichever image finishes last (this actually happened — an "etebar"-tagged image ended up containing payroll's build). Override the `TAG`/`REGISTRY` HCL *variables* instead (via matching env vars, since `--set` is for target attributes, not variables), and let each target's own `tags = [...]` in the bake file do the rest.

**Production image naming** follows the standard OCI registry format for push to the private registry:
```
registry.aatilis.ir/atlas/<service>:latest
# e.g. registry.aatilis.ir/atlas/ai-print-api:latest
#      registry.aatilis.ir/atlas/etebar:latest
```
Push with: `docker compose -f docker-compose.prod.yml --env-file .env.production push`

**npm registry:** Switchable between a local Nexus mirror (`localhost:8081` on the host) and `https://registry.npmjs.org/` — single source of truth is `./scripts/dev/set-npm-registry.sh <url>`, which updates `.npmrc`, `docker/.npmrc`, `docker-bake.hcl`, and the Dockerfiles' `ARG NPM_REGISTRY` defaults together. Never hand-edit the registry in just one of those files — they'll drift. The bake default is `http://localhost:8081/...`, **not** `host.docker.internal`: bake builds with `network=host` and drops `add-hosts` under it, so `host.docker.internal` only resolved on the laptop by accident (systemd-resolved serving `/etc/hosts`) and was `ENOTFOUND` on the office build server (1405-07-13). Bridge-network consumers (`docker/.npmrc` in dev containers, Dockerfile ARG defaults for plain `docker build --add-host`) keep `host.docker.internal`. A build host without a local Nexus overrides with `NPM_REGISTRY=<url>` in the environment. Nexus is faster on a fast connection close to the host but is itself a resource-constrained local JVM process; under heavy concurrent load (e.g. building all 6 apps at once) it can be just as slow as the public registry, so switching registries doesn't reliably fix concurrency-related timeouts — see the BuildKit cache mounts below for what actually helps. **The Nexus mirror is a hard infrastructure dependency of every `pnpm` run on the host** — the repo `.npmrc` points at `http://localhost:8081/repository/npm/`, so a host `pnpm install` fails or stalls when the `nexus` container is down. It is deliberately outside `docker-compose.dev.yml` (verified: `grep -n nexus docker-compose.dev.yml` returns nothing), so it is not part of `dev_stack.py` and not in the per-app dependency table — and since nothing auto-starts after a reboot, a card that touches `pnpm install` will silently stall with no useful error. **Steady state, settled by Saeed 1405/07/07:** Nexus stays, and the mirror is the registry — the repo `.npmrc` and `docker/.npmrc` already say so, so nothing in this repo changes. The `~/.npmrc` pointed at `registry.npmjs.org` that `docs/core/ops/BROWSER_TESTING.md` §۶ recorded is a host-level leftover outside this repo and is not the repo's business. The one operational consequence: **start the `nexus` container before any host `pnpm` run** — it is not in `docker-compose.dev.yml` and nothing auto-starts it after a reboot.

> 🟢 **Correction, 1405/07/21 (2026-10-13), later the same day: the mirror works — do NOT start a `nexus` container on dev, and there is nothing blocked here.** An earlier version of this note (session `SMO-M5`) said the container "does not exist" and that every host `pnpm` run therefore fails. The first half was a true local observation and the second half was a wrong inference from it. **What was actually measured** (`CORE-M13` on the office-server side, relayed by `PMO-M1`, plus an independent check by `SMO-M6`): the `nexus` container runs on **LXC 102 (infra)**, not on dev; on dev, `socat` forwards `localhost:8081` / `:5000` / `:5001` to `192.168.2.10`. `curl http://localhost:8081/repository/npm/is-odd` returns **200**, and `pnpm add is-odd` with this repo's `.npmrc` succeeded in **0.9 s**. So the instruction above ("start the nexus container before a host `pnpm` run") is simply **not needed on dev** — the mirror is already reachable; `docker start nexus` failing on dev is expected and means nothing. ⚠️ The repository path is **`npm`**, not `npm-group` — the latter 404s. If a host `pnpm` run does fail, send the exact error text, repo path and user to «مدیر — سرور دفتر / فاز ۰ (ادامه ۹)» rather than switching registries. Calling binaries directly (`packages/core/database/node_modules/.bin/prisma … --config …`, `node_modules/.bin/next`, `node_modules/.bin/eslint`) is still a fine habit — it skips pnpm's auto-install entirely — but it is a preference now, not a workaround.

🔴 **A `NO_MATCHING_VERSION` error is not a mirror outage — pin down, do not switch registries.** (1405/07/08, shaback A0 card 3.) `pnpm dlx knip` unpinned failed with `ERR_PNPM_NO_MATCHING_VERSION` for `@oxc-project/types@^0.150.0`. The cause is that two packages' proxy caches in Nexus are **out of sync with each other** — `@oxc-project/types` tops out at `0.147.0` while `oxc-parser` goes to `0.152.0` — so a tool whose latest release spans both is unresolvable inside the mirror while each package individually looks fine. The fix is to **pin the tool down to a version the mirror already has** (`knip@6.34.0`, whose `oxc-parser@^0.147.0` resolves exactly), not to point at `registry.npmjs.org`. The paragraph above covers mirror *timeouts*; this is a different failure mode with a different fix, and they look nothing alike: a timeout stalls, this one fails immediately with a version range in the message.

**BuildKit cache mounts (persist on this daemon across builds, wiped by `docker builder prune`/`docker system prune` but NOT by `docker image prune -a`/`docker container prune`):**
- `pnpm-store` — pnpm's content-addressable package store (`--store-dir`). Populated incrementally; content is reused across all 6 apps regardless of which app downloads a given package first.
- `corepack-cache`, `node-gyp-cache` — avoid re-fetching the pnpm binary / native-module Node headers on every layer.
- `pnpm-metadata` (mounted with `sharing=locked`, target `/root/.cache/pnpm`) — pnpm's own registry-metadata cache. Required specifically because `pnpm deploy` (used to produce the Prisma CLI runtime closure) does **not** honor `--trust-lockfile`/`npm_config_trust_lockfile` at all and always re-verifies every lockfile entry's publish date against the registry; without this shared, serialized cache, all 6 apps' concurrent `pnpm deploy` steps stampede the registry at once (this caused a real ~85-minute failure, `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION`). Plain `pnpm install` **does** honor `--trust-lockfile`, but pnpm silently ignores that same setting when placed in `.npmrc` and run as root (every RUN step here) — it has to be passed as the `--trust-lockfile` CLI flag or `npm_config_trust_lockfile` env var, never via `.npmrc`.
- **(Obsolete as of 2026-07-20, kept here for history)** The `sms`/`ai-print/core` sub-package builds used to call `tsc` directly instead of `pnpm build`, to dodge a ~150s full node_modules recreate that happened because only a partial package.json subset was copied in before `COPY . .` ran. Since the `turbo prune` rewrite gives each app a complete, self-consistent closure from the start (not a partial subset filled in later), that workaround is gone — a normal `pnpm turbo run build --filter=@atlas/${APP_NAME}...` (same as `Dockerfile.api`) now builds `@atlas/sms`/`@aipp/core` and the app itself in correct dependency order without issue.

`.dockerignore` excludes `.buildcache/` (the local `docker-bake.hcl` layer-cache dir) — if it's ever missing from there, every build's context transfer silently balloons by several GB.

**Sanity check:** `pnpm install`/`pnpm-lock.yaml`/`pnpm-workspace.yaml` are fragile — `pnpm-workspace.yaml`'s `packages:` glob is what makes this a **49**-project workspace at all (10 `apps` + 24 `packages/core` + 7 `packages/aatilis` + 4 `packages/ai-print` + 3 `services` + the root — measured 1405/07/09, when shaback became the 10th app; the number this paragraph carried before that was `27` and had gone stale, which is worse than useless here: a real clobber down to ~30 still reads as "fine" against a threshold of 27). If any `pnpm install` output ever says `Scope: all N workspace projects` with N far below that (or `turbo prune`/`pnpm --filter` can't find a package that's clearly on disk), suspect `pnpm-workspace.yaml` or `pnpm-lock.yaml` got overwritten rather than a real dependency bug — `git diff pnpm-workspace.yaml pnpm-lock.yaml` first, `git checkout` to restore if so, then `pnpm install --frozen-lockfile` to confirm it's clean before doing anything else.

**Prisma engines:** Binary engines are not downloaded at build time. The pre-downloaded binaries live in `.prisma-engines/` and are COPY'd into images at build time. Both `schema-engine` (for `migrate deploy`/`generate`) and `libquery_engine` (for runtime queries) are needed — though with Prisma 7's driver adapters (see below), the query engine is no longer actually used at app runtime; it's kept around because the CLI/schema engine path still wants it configured.

**Prisma 7 conventions (all apps + services/ai-print-api, since 2026-07-10):**
- Every app's Prisma client is instantiated with a driver adapter — `new PrismaClient({ adapter: new PrismaPg({ connectionString: ... }) })` — not a bare `datasources.url`. Follow this pattern in `lib/db.ts` (or NestJS's `PrismaService`) for any new app; don't fall back to the old Prisma 6 constructor shape.
- `prisma generate`/`migrate deploy`/`migrate status`/`migrate resolve` all take `--config prisma.config.<app>.ts`, never `--schema`. The config file's `datasource.url` uses a build-safe fallback (`process.env.X_DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build'`), not the strict `env()` helper from `prisma/config` — Prisma 7's `env()` throws at config-load time if the var is unset, which breaks `prisma generate` during the Docker build (no real DB URL exists at build time, only at container runtime).
- `docker/prod/Dockerfile`'s Prisma CLI/adapter runtime closure is produced with `pnpm --filter=@atlas/database deploy --prod /prisma-runtime` — do NOT hand-flatten individual `@prisma/*` packages with `cp -rL` again; Prisma 7's CLI dependency tree is much deeper than 6.x (`@prisma/dev`, `@prisma/studio-core` are now hard deps, and packages like `@prisma/engines`/`@prisma/adapter-pg` resolve siblings from their own pnpm virtual-store instance, not nested in their own folder) and manual flattening reliably breaks. `pnpm deploy` is the supported mechanism for this under `node-linker=isolated`.
- Each Next.js app's `next.config.ts` has `outputFileTracingIncludes` forcing in its own generated `@prisma/<app>-client` — Next's file tracer does not reliably discover it on its own (verified: it's outside the app's own directory tree). `@prisma/adapter-pg`/`@prisma/client-runtime-utils` are deliberately NOT listed there — they're covered by the `pnpm deploy` step above; adding them to `outputFileTracingIncludes` too causes a Docker `COPY` conflict (file/directory mismatch) between Next's partial trace and the deploy's copy.
- **Version policy:** `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `@prisma/client-runtime-utils`, `next`, and `eslint-config-next` are pinned to `"*"` (unbounded) in every package.json that declares them — by explicit user request, so the project always tracks the latest version, including future majors, without manual re-pinning. Run `pnpm update --latest <pkg...>` (scoped to just these packages, not the whole repo) when you want the lockfile to actually pick up a newer version — `"*"` alone doesn't auto-bump an existing lockfile.

**Workspace packages in Docker:** `@aipp/*` and `@atlas/*` packages are pnpm workspace symlinks. In production images, they are copied as full directories into `node_modules/` — not as symlinks — because symlink targets don't exist in the runner stage.

**`turbo prune` only sees real `package.json` dependencies, not tsconfig path aliases.** Several packages used to be wired into an app only via `tsconfig.json`'s `compilerOptions.paths` + `next.config.ts`'s `transpilePackages`, without a matching `"@atlas/x": "workspace:*"` entry in that app's `package.json` — this worked fine locally and under the old whole-repo `COPY . .` Dockerfile, but `turbo prune @atlas/<app> --docker` silently drops anything not in the real dependency graph. `@atlas/database` hit this for etebar/payroll/ai-print/mizban (only aatilis-panel had it as a real dep) and was added as an explicit `workspace:*` dependency to all four during the 2026-07-20 rewrite — it's genuinely a build-time dependency (Prisma schema/migrations/seed scripts + the CLI closure `pnpm --filter=@atlas/database deploy` needs), so declaring it is the correct fix, not a workaround. When adding a new workspace package to an app, always add the real dependency entry — see `docs/core/docker/DOCKER_BUILD_CHECKLIST.md` §0 for the detection script.

**New migrations:** Before starting the production container for the first time on a fresh database:
1. If the database schema already exists but has no `_prisma_migrations` table, baseline all migrations manually (insert rows into `_prisma_migrations` with the correct checksums).
2. For a truly empty database, `prisma migrate deploy` in the entrypoint handles it automatically.

**Redis auth:** The production Redis requires `REDIS_PASSWORD`. All BullMQ queue connections and the health check must pass `password: process.env['REDIS_PASSWORD'] || undefined` in their connection config.

---

## Etebar App — Key Conventions

### ⚠️ IMPORTANT: Check Implementation Map First

**Before starting any Etebar task**, read `docs/etebar/IMPLEMENTATION_MAP.md` (200 lines) — it lists all implemented pages and prevents duplicate work.

- For full context: `docs/etebar/PROJECT_CONTEXT.md` (804 lines)
- For process details: `docs/etebar/process/01-TAKHSISE-ETEBAR.md` and `02-KHARIDE-ETEBARI.md`
- For UI rules: `docs/core/AGENT_TEMPLATE.md` (277 lines)

### Overview

**Etebar** is a comprehensive organizational credit management system built with Next.js 16, featuring 20+ modules for managing personnel, suppliers, contracts, purchase requests, introductions, installments, expenses, and reports.

**Tech Stack:**
- Next.js 16 (App Router) + TypeScript (strict mode)
- PostgreSQL 16 + Prisma ORM (30+ models)
- NextAuth.js v4 (JWT-based authentication)
- Tailwind CSS v4 (RTL support)
- Metronic 9.3.4 UI theme (vendored)
- Zustand + React Query for state management

**Key Features:**
- Complete CRUD for personnel, suppliers, organizations
- Contract management with multi-party support
- Purchase request workflow with approval system
- Introduction letter generation and tracking
- Installment and expense tracking
- Comprehensive reporting and logs
- Role-based access control (RBAC)
- Persian (Jalali) date support throughout

### UI Components (Metronic)

**CRITICAL: All UI must follow Metronic guidelines. Read `docs/core/AGENT_TEMPLATE.md` before starting any UI work.**

- All UI must use the vendored Metronic theme at `vendor/metronic/`. Find the closest matching page/component in Metronic, copy its structure exactly, and only replace content — do not remove Metronic elements or invent new layouts.
- Metronic components already copied into the project live in `apps/etebar/components/`. If a needed component is missing, copy it verbatim from `vendor/metronic/components/`.
- Valid `Button` variants: `primary | mono | destructive | secondary | outline | dashed | ghost | dim | foreground | inverse`. There is no `success` or `warning` Button variant — use `secondary` or `outline` instead.
- `Badge` does have `success`, `warning`, `info` variants — safe to use.

**Metronic Reference Mapping:**

| Etebar Page | Metronic Reference |
|-------------|-------------------|
| Personnel/Users list | `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/` |
| Details + tabs | `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/` |
| Public profile | `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/public-profile/profiles/default/` |
| Company/Supplier profile | `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/company-profile/` |
| Edit profile | `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/home/user-profile/` |
| Dashboard KPI | `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-admin/` |
| Data tables | `vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/` |

**10 Hard Rules (from AGENT_TEMPLATE.md):**
1. **Copy, don't rewrite** — every page must be copied from Metronic equivalent
2. **Never remove elements** — comment unused parts with `{/* TODO */}`, don't delete
3. **Folder structure matches Metronic** — helper files (types, hooks, forms) live next to pages
4. **Copy dependencies** — if a component is missing, copy it from `vendor/metronic/.../components/`
5. **Import only from `@/components/ui/`** — never use inline classes or `style={{}}`
6. **Colors from design tokens** — `text-foreground`, `bg-card`, `border-border` — no hardcoded colors
7. **Dates always Jalali** — `import { toJalali, toJalaliDateTime } from '@atlas/persian-date'`
8. **RTL: start/end** — `ps-4` not `pl-4`, `me-2` not `mr-2`
9. **Reference path in comment** — top of every copied file: `// Source: vendor/metronic/...`
10. **Typecheck clean** — `cd apps/etebar && npx tsc --noEmit` must pass with zero errors

### Persian / Jalali Dates

- All dates shown to users must be Jalali (Shamsi). Use `@atlas/persian-date` package.
- Import: `import { toJalali, toJalaliDateTime } from '@atlas/persian-date'`
- For date pickers: `import { JalaliDatePicker } from '@/components/ui/jalali-date-picker'` (app-local re-export)
- Never use `toLocaleDateString('fa-IR')` or raw `new Date().toLocaleString` for display.

**⚠️ A calendar date must never pass through `toISOString()`.**

```ts
// Wrong — saves the previous day for anything entered before 03:30 Tehran time
value.toISOString().slice(0, 10)

// Correct — verified identical under three different TZ values
next.convert(gregorian, gregorian_en).format('YYYY-MM-DD')
```

At any **positive** UTC offset (Tehran is `+03:30`), a `Date` whose clock time is
earlier than the offset lands on the **previous day** once converted to UTC. The
clock time came from the library as "now" on an empty field, so every date entered
between 00:00 and 03:29 Tehran time was saved one day early.

Found in bazaar phase 24, in `packages/core/persian-date/src/jalali-date-picker.tsx`.
Written down here because nothing else stops it coming back: the fixed source carries
no comment, `packages/core/persian-date/` has no README, and the component is
re-exported from `@atlas/core/ui` and consumed by 11 etebar forms on a live server.

### Prisma Schema Workflow for Etebar

1. Edit `packages/core/database/prisma/etebar/schema.prisma` (canonical source).
2. Also apply the same change to `apps/etebar/prisma/schema.prisma` (keep in sync).
3. Run `pnpm --filter @atlas/database db:generate:etebar` to regenerate the client.
4. For dev DB: run `pnpm --filter @atlas/database db:push:etebar` (requires `ETEBAR_DATABASE_URL` in env or the DB container running).
5. Typecheck with `cd apps/etebar && npx tsc --noEmit` to verify zero errors before committing.

### react-hook-form + zod Resolver Typing

- When a form has both create and edit schemas (different zod objects), always type `useForm<CreateValues>` with the create schema's resolver — don't pass a union type to `zodResolver`. Cast the edit submit handler separately if needed.
- Never use `register('field' as any)` — if a field isn't in the zod schema, add it there first.

### Etebar App Structure

```
apps/etebar/
├── app/
│   ├── (auth)/              # Login, register pages
│   ├── (dashboard)/         # Dashboard layout wrapper
│   ├── dashboard/           # Main app routes
│   │   ├── personnel/       # Personnel management
│   │   ├── suppliers/       # Supplier management
│   │   ├── organizations/   # Organization management
│   │   ├── contracts/       # Contract management
│   │   ├── purchase-requests/ # Purchase request workflow
│   │   ├── introductions/   # Introduction letters
│   │   ├── introduction-requests/ # Introduction requests
│   │   ├── installments/    # Installment tracking
│   │   ├── expenses/        # Expense management
│   │   ├── credits/         # Credit management
│   │   ├── promotions/      # Promotion management
│   │   ├── reports/         # Reporting module
│   │   ├── logs/            # Activity logs
│   │   ├── users/           # User management
│   │   ├── settings/        # App settings
│   │   ├── profile/         # User profile
│   │   ├── notifications/   # Notifications
│   │   └── profit-loss/     # P&L reports
│   ├── api/                 # API routes (NextAuth, data endpoints)
│   ├── globals.css          # Global styles + Metronic CSS
│   ├── layout.tsx           # Root layout
│   └── providers.tsx        # React Query, Theme providers
├── components/
│   ├── ui/                  # Shadcn/ui + Metronic components
│   ├── layout/              # Header, Sidebar, Footer
│   └── [feature]/           # Feature-specific components
├── lib/
│   ├── auth.ts              # NextAuth config
│   ├── db.ts                # Prisma client
│   ├── utils.ts             # Utility functions
│   └── validations/         # Zod schemas
├── hooks/                   # Custom React hooks
├── prisma/
│   └── schema.prisma        # Secondary copy (for local studio)
└── package.json
```

### Documentation References

Before working on Etebar UI:
1. **Read first:** `docs/core/AGENT_TEMPLATE.md` (50 lines, quick reference)
2. **Deep dive:** `docs/core/TEMPLATE.md` (1765 lines, complete Metronic guide)
3. **App docs:** `docs/etebar/README.md` (app-specific notes)

### Common Patterns

**Data fetching:**
```typescript
// Use React Query for server state
import { useQuery } from '@tanstack/react-query'

const { data, isLoading } = useQuery({
  queryKey: ['personnel', id],
  queryFn: () => fetch(`/api/personnel/${id}`).then(r => r.json())
})
```

**Forms:**
```typescript
// Use react-hook-form + zod
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const schema = z.object({
  name: z.string().min(1, 'نام الزامی است'),
  // ...
})

const form = useForm({
  resolver: zodResolver(schema),
  defaultValues: { name: '' }
})
```

**Date display:**
```typescript
import { toJalali } from '@atlas/persian-date'

// In component
<span>{toJalali(user.createdAt)}</span>
```

**Tables:**
```typescript
// Use @tanstack/react-table + Metronic table components
import { useReactTable, getCoreRowModel } from '@tanstack/react-table'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
```

### Authentication

- NextAuth.js v4 with JWT strategy
- Session stored in HTTP-only cookie
- Protected routes use `middleware.ts` matcher
- API routes check session with `getServerSession(authOptions)`

**Default users (after seed):**
- Admin: `admin@example.com` / `123456`
- User: `user@example.com` / `123456`

### State Management

- **Server state:** React Query (`@tanstack/react-query`)
- **Client state:** Zustand for global UI state (sidebar, theme, etc.)
- **Form state:** react-hook-form

### Key Dependencies

```json
{
  "next": "*",
  "react": "19.2.4",
  "next-auth": "4.24.13",
  "@prisma/client": "*",
  "@tanstack/react-query": "5.90.21",
  "@tanstack/react-table": "8.21.3",
  "react-hook-form": "7.71.1",
  "zod": "4.3.6",
  "zustand": "5.0.11",
  "@atlas/persian-date": "workspace:*"
}
```

### Troubleshooting

**TypeScript errors after schema change:**
```bash
pnpm --filter @atlas/database db:generate:etebar
cd apps/etebar && npx tsc --noEmit
```

**Database out of sync:**
```bash
pnpm --filter @atlas/database db:push:etebar
```

**Missing Metronic component:**
1. Find it in `vendor/metronic/metronic-tailwind-react-demos/components/`
2. Copy to `apps/etebar/components/ui/`
3. Adjust imports to use `@/` alias

**Date not showing in Jalali:**
```typescript
// Wrong
<span>{new Date(date).toLocaleDateString('fa-IR')}</span>

// Correct
import { toJalali } from '@atlas/persian-date'
<span>{toJalali(date)}</span>
```
