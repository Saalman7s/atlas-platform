// New — every number on this dashboard, in one scoped module.
//
// Source of the aggregate discipline: `app/dashboard/reports/_lib/monthly-report.ts` (card 10) —
// money is always a Prisma `_sum`, the branch→city collapse happens on already-summed values, and
// the group key is the **destination** city. This file deliberately does **not** re-implement
// card 10's monthly report; `getMonthlyReport` answers a different question (every city × every
// month in a filter range) from the two this page asks (this month's top ۵ cities, and one total
// per month for six months), and feeding this page off it would mean fetching the whole
// city×month matrix to then throw almost all of it away on every dashboard load.
//
// 🔴 Role scoping is in the `where`, never in the render (§ت۹). `branchScope()` is the only place
// the viewer's branch enters a query, and for a branch-bound role with no branch it produces
// `''` — an id that matches nothing, so such a user sees *no* rows rather than *all* rows. That
// is the same deliberate choice as `waybill-access.ts`'s `restrictToCityId ?? ''`.
//
// 🔴 Months group on the stored `Waybill.monthKey` (schema line 161), never on `issuedAt`'s
// Gregorian month. Days use Tehran-local boundaries from `_lib/jalali-window.ts`, never a sliced
// UTC ISO string.
import type { Prisma } from '@prisma/barname-client'
import { db } from '@/lib/db'
import { scoped } from '@/lib/server/tenant'
import type { OverviewScope, OverviewViewer } from './overview-access'
import {
  jalaliMonthStartIso,
  monthKeyOf,
  previousMonthKey,
  recentMonthKeys,
  tehranDayEnd,
  tehranDayIso,
  tehranDayStart,
} from './jalali-window'

/** The chart window the card asks for: the last ۶ Jalali months, one series. */
const CHART_MONTHS = 6
const TOP_CITIES = 5

export interface TopCityRow {
  cityId: string
  cityName: string
  count: number
  amountRials: number
}

export interface MonthPoint {
  monthKey: string
  amountRials: number
  count: number
}

export interface OverviewStats {
  scope: OverviewScope
  /** Gregorian `YYYY-MM-DD` of today in Tehran, and of day ۱ of this Jalali month — the two
   * bounds a KPI card hands to `/dashboard/waybills?from=…&to=…` so the link proves the number. */
  todayIso: string
  monthStartIso: string
  monthKey: string

  /** Issuance side (`CARRIER` + `ORIGIN_BRANCH`); `null` ⇒ card dropped for this role. */
  issuedToday: number | null
  inTransit: number | null

  /** Distribution side (`CARRIER` + `DEST_BRANCH`); `null` ⇒ card dropped for this role. */
  awaitingDistribution: number | null
  deliveredToday: number | null
  openDiscrepancies: { total: number; shortage: number; lost: number } | null
  /** Rials collected on delivery today (پس‌کرایه) — shown only to `CITY_AGENT`, whose own page
   * is where that cash is registered. */
  collectedTodayRials: number | null

  /** Money side (`CARRIER` + `ORIGIN_BRANCH`); `null` ⇒ §ت۹ gives this role no amount surface. */
  monthAmountRials: number | null
  monthCount: number | null
  prevMonthAmountRials: number | null

  topCities: TopCityRow[]
  months: MonthPoint[]
}

/**
 * The viewer's branch restriction as a `Waybill` filter. `{}` means carrier-wide and is only
 * ever produced for `CARRIER` scope.
 */
function branchScope(viewer: OverviewViewer): Prisma.WaybillWhereInput {
  if (viewer.scope === 'ORIGIN_BRANCH') return { originBranchId: viewer.branchId ?? '' }
  if (viewer.scope === 'DEST_BRANCH') return { destBranchId: viewer.branchId ?? '' }
  return {}
}

function waybillWhere(viewer: OverviewViewer, extra: Prisma.WaybillWhereInput = {}): Prisma.WaybillWhereInput {
  return scoped<Prisma.WaybillWhereInput>(viewer.carrierId, { ...branchScope(viewer), ...extra })
}

export async function getOverviewStats(
  viewer: OverviewViewer,
  now: Date = new Date(),
): Promise<OverviewStats> {
  const todayIso = tehranDayIso(now)
  const dayStart = tehranDayStart(todayIso)
  const dayEnd = tehranDayEnd(todayIso)
  const monthKey = monthKeyOf(now)
  const prevKey = previousMonthKey(monthKey)
  const chartKeys = recentMonthKeys(CHART_MONTHS, now)

  // Which card groups this role has data for (§ت۹). A role with no data for a group gets `null`
  // and the page drops the card, rather than rendering a zero that reads like "nothing happened
  // today" when the truth is "this is not your number".
  const showIssuance = viewer.scope !== 'DEST_BRANCH'
  const showDistribution = viewer.scope !== 'ORIGIN_BRANCH'
  const showMoney = viewer.scope !== 'DEST_BRANCH'
  const showCollected = viewer.scope === 'DEST_BRANCH'

  const branch = branchScope(viewer)
  /** `Delivery` carries its own `carrierId`; the branch restriction has to travel through the
   * `waybill` relation, since a delivery has no branch column of its own. */
  const deliveryWhere = (extra: Prisma.DeliveryWhereInput): Prisma.DeliveryWhereInput =>
    scoped<Prisma.DeliveryWhereInput>(viewer.carrierId, {
      ...extra,
      ...(Object.keys(branch).length > 0 ? { waybill: branch } : {}),
    })

  const [
    issuedToday,
    inTransit,
    awaitingDistribution,
    deliveredToday,
    discrepancyGroups,
    collectedAgg,
    monthAgg,
    prevMonthAgg,
    topCityGroups,
    monthGroups,
  ] = await Promise.all([
    showIssuance
      ? db.waybill.count({ where: waybillWhere(viewer, { issuedAt: { gte: dayStart, lte: dayEnd } }) })
      : Promise.resolve(null),
    showIssuance ? db.waybill.count({ where: waybillWhere(viewer, { status: 'IN_TRANSIT' }) }) : Promise.resolve(null),
    showDistribution
      ? db.waybill.count({ where: waybillWhere(viewer, { status: 'AWAITING_DISTRIBUTION' }) })
      : Promise.resolve(null),
    showDistribution
      ? db.delivery.count({ where: deliveryWhere({ deliveredAt: { gte: dayStart, lte: dayEnd } }) })
      : Promise.resolve(null),
    // «کسری/مفقودی باز»: the `Discrepancy` model has no resolved/closed flag of its own (ت۸), so
    // "open" is read off the waybill it belongs to — still sitting in `SHORTAGE`/`LOST` and not
    // yet moved on to `CLOSED` by a HQ expert. Counting `Discrepancy` rows outright would keep
    // counting every case the carrier has already settled, and the number would only ever grow.
    showDistribution
      ? db.discrepancy.groupBy({
          by: ['kind'],
          where: scoped<Prisma.DiscrepancyWhereInput>(viewer.carrierId, {
            waybill: { ...branch, status: { in: ['SHORTAGE', 'LOST'] } },
          }),
          _count: { _all: true },
        })
      : Promise.resolve(null),
    showCollected
      ? db.delivery.aggregate({
          where: deliveryWhere({ deliveredAt: { gte: dayStart, lte: dayEnd } }),
          _sum: { collectedAmount: true },
        })
      : Promise.resolve(null),
    showMoney
      ? db.waybill.aggregate({ where: waybillWhere(viewer, { monthKey }), _sum: { amount: true }, _count: { _all: true } })
      : Promise.resolve(null),
    showMoney
      ? db.waybill.aggregate({ where: waybillWhere(viewer, { monthKey: prevKey }), _sum: { amount: true } })
      : Promise.resolve(null),
    // Top destination cities — grouped on `destBranchId` because Prisma `groupBy` cannot group on
    // a relation field, then collapsed branch→city below (same as card 10's monthly report: a
    // city with two branches must appear once).
    db.waybill.groupBy({
      by: ['destBranchId'],
      where: waybillWhere(viewer, { monthKey }),
      _count: { _all: true },
      _sum: { amount: true },
    }),
    showMoney
      ? db.waybill.groupBy({
          by: ['monthKey'],
          where: waybillWhere(viewer, { monthKey: { in: chartKeys } }),
          _count: { _all: true },
          _sum: { amount: true },
        })
      : Promise.resolve(null),
  ])

  const topCities = await collapseToCities(topCityGroups)

  return {
    scope: viewer.scope,
    todayIso,
    monthStartIso: jalaliMonthStartIso(now),
    monthKey,
    issuedToday,
    inTransit,
    awaitingDistribution,
    deliveredToday,
    openDiscrepancies: discrepancyGroups
      ? discrepancyGroups.reduce(
          (acc, row) => {
            const n = row._count._all
            if (row.kind === 'SHORTAGE') acc.shortage += n
            else if (row.kind === 'LOST') acc.lost += n
            acc.total += n
            return acc
          },
          { total: 0, shortage: 0, lost: 0 },
        )
      : null,
    collectedTodayRials: collectedAgg ? (collectedAgg._sum.collectedAmount ?? 0) : null,
    monthAmountRials: monthAgg ? (monthAgg._sum.amount ?? 0) : null,
    monthCount: monthAgg ? monthAgg._count._all : null,
    prevMonthAmountRials: prevMonthAgg ? (prevMonthAgg._sum.amount ?? 0) : null,
    topCities,
    // Every requested month is present in the series even when it has no rows at all — a missing
    // category would silently shift the chart's x-axis and line up a month's value under the
    // wrong label.
    months: chartKeys.map((key) => {
      const row = monthGroups?.find((g) => g.monthKey === key)
      return { monthKey: key, amountRials: row?._sum.amount ?? 0, count: row?._count._all ?? 0 }
    }),
  }
}

async function collapseToCities(
  groups: Array<{ destBranchId: string; _count: { _all: number }; _sum: { amount: number | null } }>,
): Promise<TopCityRow[]> {
  if (groups.length === 0) return []

  const branchIds = [...new Set(groups.map((g) => g.destBranchId))]
  const branches = await db.branch.findMany({
    where: { id: { in: branchIds } },
    select: { id: true, cityId: true, city: { select: { name: true } } },
  })
  const branchCity = new Map(branches.map((b) => [b.id, { cityId: b.cityId, cityName: b.city.name }] as const))

  const byCity = new Map<string, TopCityRow>()
  for (const g of groups) {
    const city = branchCity.get(g.destBranchId)
    if (!city) continue
    const row = byCity.get(city.cityId) ?? { cityId: city.cityId, cityName: city.cityName, count: 0, amountRials: 0 }
    // Integer addition of two values Prisma already summed, not a second pass over raw rows.
    row.count += g._count._all
    row.amountRials += g._sum.amount ?? 0
    byCity.set(city.cityId, row)
  }

  return [...byCity.values()].sort((a, b) => b.count - a.count || b.amountRials - a.amountRials).slice(0, TOP_CITIES)
}
