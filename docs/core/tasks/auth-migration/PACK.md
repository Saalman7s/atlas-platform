# core / auth-migration — phase 1: identity provider + pilot app

spec: `docs/core/auth/SSO_DESIGN.md` · decisions: `docs/core/auth/DECISIONS.md` (cited as `تN`, open questions `سN`)
copy reference for this phase: no single app — each card names its own `copy:`. New service is `apps/atlas-id`, port **3021** (verified free, compose + host).
parallel sessions: 2. Commit prefix: `feat(auth):` unless a card says otherwise.

Phase 1 delivers the identity service and **one** pilot cutover (kalapix, `ت۶`). The other eight
apps are deliberately not carded yet.

## 🔴 Two pack-level gates — read before dispatching anything

**Gate 1 — `pnpm install` is required by cards 3, 4, 5, 9 and forbidden by default.** `AGENTS.md`
makes the `nexus` container a hard dependency of every host `pnpm` run, it is not in
`docker-compose.dev.yml`, and nothing auto-starts after reboot — so an install stalls with no useful
error. **Confirm nexus is up before dispatching wave 2, and tell the worker it is up.** Wave 1
(cards 1, 2, 6, 7, 8) is install-free by design and can run today.

**Gate 2 — card 10 is blocked on `س۱`** (may the verified-identity assertion be platform-wide at
all). Do not dispatch it until Saeed answers. Cards 1–9 do not depend on that answer.

Do not start Docker services for any card in this pack. No card needs one; the acceptance tests are
schema validation, fixtures and typecheck. Card 9's live browser flow goes to `impl-verify`.

## Waves

| wave | cards | gate |
|---|---|---|
| 1 | 1 · 2 · 6 · 7 → then 8 | none — install-free, dispatch now |
| 2 | 3 · 4 · 5 → then 9 | nexus up (gate 1); card 3 needs card 1's findings and card 2's schema |
| 3 | 10 | `س۱` answered (gate 2) |

## Ownership and status

| # | paths | agent | status | commit |
|---|---|---|---|---|
| [1](./cards/01.md) | docs/core/auth/BETTER_AUTH_SPIKE.md | impl-build | ⬜ | |
| [2](./cards/02.md) | packages/core/database/prisma/identity/** · prisma.config.identity.ts | impl-build | ⬜ | |
| [3](./cards/03.md) | apps/atlas-id/** | impl-build | ⬜ | |
| [4](./cards/04.md) | docker-compose.dev.yml · .env.development.example · .env.production.example | impl-build | ⬜ | |
| [5](./cards/05.md) | packages/core/auth/v2/** · packages/core/auth/index.ts | impl-build | ⬜ | |
| [6](./cards/06.md) | scripts/auth-migration/** | impl-build | ⬜ | |
| [7](./cards/07.md) | packages/core/database/prisma/{aatilis,ai-print,bazaar,etebar,kalapix,mizban,payroll,smart-org,vakil-yar}/schema.prisma | impl-build | ⬜ | |
| [8](./cards/08.md) | apps/{aatilis-panel,bazaar,etebar,mizban,payroll,vakil-yar}/prisma/schema.prisma | impl-chore | ⬜ | |
| [9](./cards/09.md) | apps/kalapix/lib/auth.ts · apps/kalapix/middleware.ts · apps/kalapix/app/api/auth/** · apps/kalapix/package.json | impl-build | ⬜ | |
| [10](./cards/10.md) | apps/etebar/lib/identity/publish-assertion.ts · apps/etebar/lib/identity/claims.ts | impl-build | ⛔ `س۱` | |

Card 2 owns the **new** `identity` schema dir; card 7 owns the **nine existing** ones. Disjoint.
