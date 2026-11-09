// Source: `apps/etebar/app/dashboard/reports/financial/page.tsx` (the `db` aggregate half,
// 1-45) — adapted from a single org-wide P&L aggregate to a city × `monthKey` group, because
// that is this app's own report shape (§ت۸).
//
// 🔴 ت۸ / card 7's `monthKeyOf`: this groups on the stored `Waybill.monthKey` field — never a
// Gregorian calendar month read straight off `issuedAt`, never a sliced UTC ISO date string. See
// `_lib/report-query.ts` for why.
//
// 🔴 Group key is the **destination** city (`destBranch.city`), not the origin — this report is
// about where cargo distribution happened, which is `destBranch`. Origin grouping also
// typechecks (both are `Branch` relations) and looks equally plausible, which is exactly why this
// needs to be said in a comment and not left to be re-derived by whoever edits this file next.
//
// Shared by both the page (`monthly/page.tsx`) and the export route
// (`app/api/reports/[key]/export/route.ts`) — one query function, so the number on screen and the
// number in the downloaded xlsx can never drift apart from running two independent aggregates.
import { db } from '@/lib/db'
import { scoped } from '@/lib/server/tenant'
import type { Prisma } from '@prisma/barname-client'
import type { ReportFilters } from './report-query'
import { monthKeyRange } from './report-query'

export interface MonthlyCityRow {
  cityId: string
  cityName: string
  monthKey: string
  count: number
  pieces: number
  /** Rials, `Int` — summed in Prisma below, never accumulated from individual `amount` values in
   * JS (§ت۸). The one `+=` in this file (branch → city collapse, below) adds together numbers
   * Prisma already summed; it is integer addition of two already-exact sums, not a second pass
   * over raw rows, so it carries none of the rounding risk the rule exists to prevent. */
  amountRials: number
  delivered: number
  shortage: number
  lost: number
}

function buildWhere(carrierId: string, filters: ReportFilters): Prisma.WaybillWhereInput {
  const monthRange = monthKeyRange(filters)
  return scoped<Prisma.WaybillWhereInput>(carrierId, {
    ...(monthRange.gte || monthRange.lte ? { monthKey: monthRange } : {}),
    ...(filters.cityId ? { destBranch: { cityId: filters.cityId } } : {}),
  })
}

export async function getMonthlyReport(carrierId: string, filters: ReportFilters): Promise<MonthlyCityRow[]> {
  const where = buildWhere(carrierId, filters)

  // Count/pieces/amount: Prisma `_sum`/`_count`, grouped on `destBranchId` — Prisma `groupBy` has
  // no way to group on a relation field (`destBranch.city`) directly, only on this model's own
  // scalar columns, so the city-level grouping happens in the collapse step below instead.
  const grouped = await db.waybill.groupBy({
    by: ['destBranchId', 'monthKey'],
    where,
    _count: { _all: true },
    _sum: { pieces: true, amount: true },
  })
  if (grouped.length === 0) return []

  const branchIds = [...new Set(grouped.map((g) => g.destBranchId))]
  const branches = await db.branch.findMany({
    where: { id: { in: branchIds } },
    select: { id: true, cityId: true, city: { select: { name: true } } },
  })
  const branchCity = new Map(branches.map((b) => [b.id, { cityId: b.cityId, cityName: b.city.name }] as const))

  // Delivered/shortage/lost are counts, not money — tallying them in JS off `Delivery`/
  // `Discrepancy` **existence** is deliberate and reads sturdier than `Waybill.status`: a waybill
  // that reaches `CLOSED` (§ت۸: `DELIVERED | SHORTAGE | LOST → CLOSED`) keeps its `Delivery` row
  // (demo seed: card 3 writes `Delivery` for `DELIVERED`/`CLOSED`) or its `Discrepancy` row
  // (seeded for `SHORTAGE`/`LOST`) even after the status itself no longer says which of the three
  // it closed from. Reading `status === 'DELIVERED'` directly would silently undercount every
  // waybill a HQ expert has since closed.
  const outcomeRows = await db.waybill.findMany({
    where,
    select: {
      destBranchId: true,
      monthKey: true,
      delivery: { select: { id: true } },
      discrepancies: { select: { kind: true } },
    },
  })

  const outcomeKey = (destBranchId: string, monthKey: string) => `${destBranchId}|${monthKey}`
  const outcomes = new Map<string, { delivered: number; shortage: number; lost: number }>()
  for (const w of outcomeRows) {
    const key = outcomeKey(w.destBranchId, w.monthKey)
    const o = outcomes.get(key) ?? { delivered: 0, shortage: 0, lost: 0 }
    if (w.delivery) o.delivered += 1
    for (const d of w.discrepancies) {
      if (d.kind === 'SHORTAGE') o.shortage += 1
      else if (d.kind === 'LOST') o.lost += 1
    }
    outcomes.set(key, o)
  }

  // Branch-level groups collapse into city-level rows — a city with two branches must appear once
  // per month, not once per branch.
  const byCity = new Map<string, MonthlyCityRow>()
  for (const g of grouped) {
    const branch = branchCity.get(g.destBranchId)
    if (!branch) continue
    const key = `${branch.cityId}|${g.monthKey}`
    const o = outcomes.get(outcomeKey(g.destBranchId, g.monthKey)) ?? { delivered: 0, shortage: 0, lost: 0 }
    const row =
      byCity.get(key) ??
      ({
        cityId: branch.cityId,
        cityName: branch.cityName,
        monthKey: g.monthKey,
        count: 0,
        pieces: 0,
        amountRials: 0,
        delivered: 0,
        shortage: 0,
        lost: 0,
      } satisfies MonthlyCityRow)
    row.count += g._count._all
    row.pieces += g._sum.pieces ?? 0
    row.amountRials += g._sum.amount ?? 0
    row.delivered += o.delivered
    row.shortage += o.shortage
    row.lost += o.lost
    byCity.set(key, row)
  }

  return [...byCity.values()].sort((a, b) =>
    a.monthKey === b.monthKey ? a.cityName.localeCompare(b.cityName) : a.monthKey.localeCompare(b.monthKey),
  )
}
