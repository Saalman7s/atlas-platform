// Source: apps/etebar/app/dashboard/suppliers/page.tsx:11-48
// (Container / Toolbar / Suspense shell)
//
// Differences:
//  ۱. Auth: SYSTEM_ADMIN and HQ_EXPERT only — §ت۹ «نقش ناظر مرکزی و نقش ادمین».
//  ۲. Data fetched server-side (RSC pattern used throughout barname) — no API route needed.
//  ۳. No «افزودن» action — this is a read-only outbox; every row was written by card 6's SMS wrapper.
//  ۴. No `@/lib/api-helpers` (etebar-local); errors are plain redirects on the server side.
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { currentUser } from '@atlas/auth'
import type { Prisma, Role, SmsStatus } from '@prisma/barname-client'
import { Container, Skeleton, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { db } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { scoped } from '@/lib/server/tenant'
import type { SmsRow } from './_components/sms-table'
import { SmsTable } from './_components/sms-table'

const SMS_ROLES: readonly Role[] = ['SYSTEM_ADMIN', 'HQ_EXPERT']
const PAGE_SIZE = 25

type RawSearchParams = Record<string, string | string[] | undefined>

function one(raw: RawSearchParams, key: string): string {
  const v = raw[key]
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? ''
}

interface PageProps {
  searchParams: Promise<RawSearchParams>
}

export default async function SmsPage({ searchParams }: PageProps) {
  // Auth check — §ت۹: only SYSTEM_ADMIN and HQ_EXPERT reach this page.
  const user = await currentUser(authOptions)
  if (!user?.organizationId) redirect('/login')
  const role = user.role as unknown as Role
  if (!SMS_ROLES.includes(role)) redirect('/dashboard')

  const carrierId = user.organizationId

  const params = await searchParams
  const rawPage = Number(one(params, 'page'))
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1
  const rawStatus = one(params, 'status')
  const status: SmsStatus | undefined =
    rawStatus === 'QUEUED' || rawStatus === 'SENT' || rawStatus === 'FAILED'
      ? (rawStatus as SmsStatus)
      : undefined
  const search = one(params, 'search')

  const and: Prisma.SmsMessageWhereInput[] = []
  if (status) and.push({ status })
  if (search) and.push({ OR: [{ to: { contains: search } }, { body: { contains: search } }] })

  const where = scoped<Prisma.SmsMessageWhereInput>(
    carrierId,
    and.length > 0 ? { AND: and } : {},
  )

  const [rows, total] = await Promise.all([
    db.smsMessage.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        to: true,
        template: true,
        status: true,
        body: true,
        sentAt: true,
        waybillId: true,
        waybill: { select: { id: true, number: true } },
      },
    }),
    db.smsMessage.count({ where }),
  ])

  const tableRows: SmsRow[] = rows.map((r) => ({
    id: r.id,
    to: r.to,
    template: r.template,
    status: r.status,
    body: r.body,
    sentAt: r.sentAt ? r.sentAt.toISOString() : null,
    waybillId: r.waybillId,
    waybillNumber: r.waybill?.number ?? null,
  }))

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>صندوق پیامک</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              در محیط دمو هیچ پیامکی ارسال نمی‌شود
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
          <SmsTable rows={tableRows} total={total} page={page} pageSize={PAGE_SIZE} />
        </Suspense>
      </Container>
    </>
  )
}
