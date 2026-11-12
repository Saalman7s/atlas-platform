// Source: apps/etebar/app/dashboard/suppliers/page.tsx:11-48 (Container / Toolbar / Suspense +
// Skeleton shell)
//
// Differences from the reference, both deliberate: this is a **server component** that reads
// `searchParams` and queries `db` through `scoped()` itself — card ۸ owns no API path (card ۷ owns
// `app/api/waybills/**`), so there is nothing to fetch from the client — and the Toolbar carries
// no "add" action: issuing a waybill is the ISSUER's own page (`/dashboard/issue`, card ۷) and
// this page has no waybill-writing surface of any kind (پیوست۱ بند۲).
import { Suspense } from 'react'
import type { Prisma } from '@prisma/barname-client'
import Link from 'next/link'
import { Button, Container, KeenIcon, Skeleton, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { db } from '@/lib/db'
import { scoped } from '@/lib/server/tenant'
import { WaybillsFilters } from './_components/waybills-filters'
import { WaybillsTable } from './_components/waybills-table'
import { roleLabels } from './_lib/waybill-labels'
import { requireWaybillViewer } from './_lib/waybill-access'
import {
  buildWaybillOrderBy,
  buildWaybillWhere,
  parseWaybillSearchParams,
  type RawSearchParams,
} from './_lib/waybill-query'

interface PageProps {
  searchParams: Promise<RawSearchParams>
}

export default async function WaybillsPage({ searchParams }: PageProps) {
  const viewer = await requireWaybillViewer()
  const query = parseWaybillSearchParams(await searchParams)

  const where = buildWaybillWhere(viewer.carrierId, query, viewer.restrictToCityId)

  // Server-side paging on purpose: the demo carries ~۱۶k waybills (ا۴), so the page fetches one
  // page and the row count, never the whole table into `getPaginationRowModel()`.
  const [rows, total, cities] = await Promise.all([
    db.waybill.findMany({
      where,
      orderBy: buildWaybillOrderBy(query),
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      select: {
        id: true,
        number: true,
        status: true,
        freightMode: true,
        senderName: true,
        receiverName: true,
        receiverPhone: true,
        pieces: true,
        amount: true,
        issuedAt: true,
        originBranch: { select: { city: { select: { name: true } } } },
        destBranch: { select: { city: { select: { name: true } } } },
      },
    }),
    db.waybill.count({ where }),
    db.city.findMany({
      where: scoped<Prisma.CityWhereInput>(viewer.carrierId),
      orderBy: { name: 'asc' },
      select: { id: true, name: true },
    }),
  ])

  // ISSUER only: its own city is the one the server already pinned the query to, so the heading
  // says so rather than letting the user wonder why the list looks short.
  const ownCity =
    viewer.restrictToCityId === null
      ? null
      : (cities.find((c) => c.id === viewer.restrictToCityId)?.name ?? null)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>بارنامه‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              {ownCity
                ? `بارنامه‌های صادرشده در ${ownCity} — جست‌وجو، فیلتر و مشاهده‌ی جزئیات`
                : 'جست‌وجو، فیلتر و مشاهده‌ی جزئیات بارنامه‌ها در همه‌ی شهرها'}
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            {/* نقش کاربر، و برای صادرکننده (تنها نقشی که صدور دارد، ت۹) میان‌بر «بارنامه جدید» به
                /dashboard/issue — BRB-M7: سعید آن را در لیست ندید. خود فهرست ویرایش ندارد (پیوست۱ بند۲). */}
            <span className="text-sm text-muted-foreground">{roleLabels[viewer.role]}</span>
            {viewer.role === 'ISSUER' && (
              <Link href="/dashboard/issue">
                <Button variant="primary" size="sm">
                  <KeenIcon icon="plus" className="me-2" />
                  بارنامه جدید
                </Button>
              </Link>
            )}
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<Skeleton className="h-10 w-full" />}>
            <WaybillsFilters cities={cities} lockedCityName={ownCity} />
          </Suspense>
          <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
            <WaybillsTable
              rows={rows.map((row) => ({
                id: row.id,
                number: row.number,
                status: row.status,
                freightMode: row.freightMode,
                senderName: row.senderName,
                receiverName: row.receiverName,
                receiverPhone: row.receiverPhone,
                pieces: row.pieces,
                amount: row.amount,
                issuedAt: row.issuedAt.toISOString(),
                originCity: row.originBranch.city.name,
                destCity: row.destBranch.city.name,
              }))}
              total={total}
              page={query.page}
              pageSize={query.pageSize}
              sort={query.sort}
              dir={query.dir}
            />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
