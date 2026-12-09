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

---

# Git Save Workflow (MANDATORY — all agents must follow)

NOTE: Roshdaneh+ is a git worktree of atlas-platform (shares .git). Changes here are part of atlas-platform repo.

After EVERY change made to this project, you MUST save/push to ALL THREE destinations:

## 1. Local system folder
The project's working directory on the user's machine. Changes are already saved locally by editing files.

## 2. Own Git server: https://git.bonyad-roshd.ir/
- Remote name: `origin` (inherited from atlas-platform)
- SSH host `bonyad` = 192.168.254.70:2222, key ~/.ssh/id_ed25519_bonyad
- Push all branches: `git push origin --all` (and tags if any)
- If the server is unreachable (office VPN needed), REMEMBER the pending changes and push as soon as the server is back online. Do NOT skip or forget.

## 3. GitHub
- Account: GitHub user `Saalman7s` (SSH key `~/.ssh/id_ed25519_github`); never store passwords in this file.
- Remote name: `github` (git@github.com:Saalman7s/atlas-platform.git, key ~/.ssh/id_ed25519_github)
- Push all branches: `git push github --all`

## Rules
- Always push to BOTH remotes after every change. Never push to only one.
- If git.bonyad-roshd.ir is down, queue the push and retry on next interaction or when connectivity returns. Track pending pushes.
- GitHub repos are PRIVATE with 0 collaborators. Keep them that way.
- Never leave changes unpushed to either remote.
- When a new branch is created, push it to both remotes.
- When committing, always commit locally first, then push to both remotes.
- If the git server was down during a session, at the start of the next session check and push any pending changes to origin.

## Remote reference (inherited from atlas-platform)
- origin = bonyad:bonyad-roshd/atlas-platform.git
- github = git@github.com:Saalman7s/atlas-platform.git

## Pending pushes tracker
If origin (git.bonyad-roshd.ir) is unreachable, record the pending branch/commit here and retry on next session:
- Previous pending history through d35c1493d is now available on feat/salman/roshdaneh-audit-20261209 at both remotes. The original internal branch remains divergent and was not rewritten.
- Submodule packages/core, feat/salman/hosting-module @ 43894f7 (pushed to internal origin; GitHub mirror is not available)
- feat/salman/bonyad-bale-otp @ 8e8b0ea50 is saved on both remotes as backup/salman/bonyad-bale-otp-20261209. The original branch name stays divergent on origin (2605 ahead / 2511 behind) and needs a merge/force decision.
