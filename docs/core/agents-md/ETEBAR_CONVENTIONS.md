# Etebar App — Key Conventions

> Moved out of the repo-root `AGENTS.md` on 1405/08/05 (EXC-M2, card A2) to keep the
> core file under 15KB. Nothing below was altered beyond the heading levels (each
> dropped one level, since this is now its own file) — see the core AGENTS.md index
> table for when to read this.
>
> **Known staleness, not reconciled by this move:** `docs/etebar/README.md` says
> Next.js 15 + Auth.js v5; the conventions below (and the rest of this repo's current
> AGENTS.md) say Next.js 16 + NextAuth v4. The "10 Hard Rules" Metronic table below
> also predates `docs/core/AGENT_TEMPLATE.md`'s current 14-rule list (e.g. it says
> import UI from `@/components/ui/`; `AGENT_TEMPLATE.md` rule 5 says the opposite —
> `@atlas/ui`, never `@/components/ui/`). Flagged for a human to resolve; this card
> only moves text, it does not referee the contradiction.

## ⚠️ IMPORTANT: Check Implementation Map First

**Before starting any Etebar task**, read `docs/etebar/IMPLEMENTATION_MAP.md` (200 lines) — it lists all implemented pages and prevents duplicate work.

- For full context: `docs/etebar/PROJECT_CONTEXT.md` (804 lines)
- For process details: `docs/etebar/process/01-TAKHSISE-ETEBAR.md` and `02-KHARIDE-ETEBARI.md`
- For UI rules: `docs/core/AGENT_TEMPLATE.md` (277 lines)

## Overview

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

## UI Components (Metronic)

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

## Persian / Jalali Dates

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

## Prisma Schema Workflow for Etebar

1. Edit `packages/core/database/prisma/etebar/schema.prisma` (canonical source).
2. Also apply the same change to `apps/etebar/prisma/schema.prisma` (keep in sync).
3. Run `pnpm --filter @atlas/database db:generate:etebar` to regenerate the client.
4. For dev DB: run `pnpm --filter @atlas/database db:push:etebar` (requires `ETEBAR_DATABASE_URL` in env or the DB container running).
5. Typecheck with `cd apps/etebar && npx tsc --noEmit` to verify zero errors before committing.

## react-hook-form + zod Resolver Typing

- When a form has both create and edit schemas (different zod objects), always type `useForm<CreateValues>` with the create schema's resolver — don't pass a union type to `zodResolver`. Cast the edit submit handler separately if needed.
- Never use `register('field' as any)` — if a field isn't in the zod schema, add it there first.

## Etebar App Structure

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

## Documentation References

Before working on Etebar UI:
1. **Read first:** `docs/core/AGENT_TEMPLATE.md` (50 lines, quick reference)
2. **Deep dive:** `docs/core/TEMPLATE.md` (1765 lines, complete Metronic guide)
3. **App docs:** `docs/etebar/README.md` (app-specific notes)

## Common Patterns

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

## Authentication

- NextAuth.js v4 with JWT strategy
- Session stored in HTTP-only cookie
- Protected routes use `middleware.ts` matcher
- API routes check session with `getServerSession(authOptions)`

**Default users (after seed):**
- Admin: `admin@example.com` / `123456`
- User: `user@example.com` / `123456`

## State Management

- **Server state:** React Query (`@tanstack/react-query`)
- **Client state:** Zustand for global UI state (sidebar, theme, etc.)
- **Form state:** react-hook-form

## Key Dependencies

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

## Troubleshooting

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
