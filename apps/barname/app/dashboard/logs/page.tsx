// Source: apps/etebar/app/dashboard/logs/page.tsx (26 lines, whole file)
//
// Key differences from the etebar reference (all deliberate):
//   • `metadata.title` → «سابقه‌ی تغییرات | بارنامه»
//   • roles: `SYSTEM_ADMIN` and `HQ_EXPERT` (ت۹), not etebar's `SUPER_ADMIN`
//   • Server component: reads `searchParams`, queries `db.activityLog` through `scoped()`,
//     passes `rows`+`total` down — no `/api/logs` route, no client-side react-query.
//   • `currentUser` from `@atlas/auth` (not `@/lib/current-user`, etebar-local), combined with
//     `authOptions` from `@/lib/auth`.
//   • `user.role` cast once as `Role` from `@prisma/barname-client` to avoid TS2367.
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { currentUser } from '@atlas/auth'
import { toJalaliDateTime } from '@atlas/persian-date'
import type { Role } from '@prisma/barname-client'
import {
  Container,
  Skeleton,
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@atlas/ui'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { getCarrierId, scoped } from '@/lib/server/tenant'
import { LogsFilters } from './_components/logs-filters'
import { LogsList } from './_components/logs-list'

export const metadata = { title: 'سابقه‌ی تغییرات | بارنامه' }

const PAGE_SIZE = 25
const ALLOWED_ROLES: Role[] = ['SYSTEM_ADMIN', 'HQ_EXPERT']

interface RawSearchParams {
  action?: string
  entity?: string
  search?: string
  page?: string
  from?: string
  to?: string
  /** card 19: `offline=offline` filters to rows that have the «(ثبت آفلاین» suffix */
  offline?: string
}

interface PageProps {
  searchParams: Promise<RawSearchParams>
}

function str(v: string | undefined): string {
  return typeof v === 'string' ? v.trim() : ''
}

export default async function LogsPage({ searchParams }: PageProps) {
  const user = await currentUser(authOptions)
  if (!user?.organizationId) redirect('/login')

  const role = user.role as unknown as Role
  if (!ALLOWED_ROLES.includes(role)) redirect('/dashboard')

  const carrierId = getCarrierId({ carrierId: user.organizationId })
  const raw = await searchParams

  const action   = str(raw.action)
  const entity   = str(raw.entity)
  const search   = str(raw.search)
  const from     = str(raw.from)   // Gregorian YYYY-MM-DD (JalaliDatePicker output)
  const to       = str(raw.to)     // Gregorian YYYY-MM-DD
  const offline  = str(raw.offline) === 'offline'
  const page     = Math.max(1, parseInt(str(raw.page) || '1', 10))

  const where = scoped(carrierId, {
    ...(action ? { action } : {}),
    ...(entity ? { entity } : {}),
    // card 19: offline filter — matches the «(ثبت آفلاین» suffix appended by activity-log.ts
    ...(offline ? { description: { contains: '(ثبت آفلاین', mode: 'insensitive' as const } } : {}),
    ...(search
      ? {
          OR: [
            { description: { contains: search, mode: 'insensitive' as const } },
            { userEmail:   { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {}),
    ...(from || to
      ? {
          createdAt: {
            ...(from ? { gte: new Date(`${from}T00:00:00+03:30`) } : {}),
            ...(to   ? { lte: new Date(`${to}T23:59:59+03:30`)   } : {}),
          },
        }
      : {}),
  })

  const [rawRows, total] = await Promise.all([
    db.activityLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip:  (page - 1) * PAGE_SIZE,
      take:  PAGE_SIZE,
      select: {
        id:          true,
        action:      true,
        entity:      true,
        entityId:    true,
        description: true,
        userEmail:   true,
        createdAt:   true,
      },
    }),
    db.activityLog.count({ where }),
  ])

  const rows = rawRows.map((r) => ({
    id:          r.id,
    action:      r.action,
    entity:      r.entity,
    entityId:    r.entityId,
    description: r.description,
    userEmail:   r.userEmail,
    createdAt:   toJalaliDateTime(r.createdAt),
  }))

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>سابقه‌ی تغییرات</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              سابقه‌ی تمام رویدادهای سامانه — فقط‌خواندنی
            </p>
          </ToolbarHeading>
          <ToolbarActions />
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<Skeleton className="h-14 w-full" />}>
            <LogsFilters />
          </Suspense>
          <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
            <LogsList rows={rows} total={total} page={page} pageSize={PAGE_SIZE} />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
