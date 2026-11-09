// New — ا۲ (`PACK.md` §۵): "representative settlement" per destination-city agency. `gross` is a
// Prisma `_sum` (same discipline as `monthly-report.ts`); `computeSettlement` (card 6,
// `@/lib/server/settlement`) is then called **once per city**, on that already-aggregated gross —
// never once per `Waybill` row and then summed, which is the exact double-rounding the card warns
// against (`SettlementRule.percent` is `Float`, schema line 260).
//
// Shared by the page (`settlement/page.tsx`) and the export route, same reason as
// `monthly-report.ts`: one query, so the screen and the xlsx cannot disagree.
import { db } from '@/lib/db'
import { scoped } from '@/lib/server/tenant'
import { computeSettlement } from '@/lib/server/settlement'
import type { Prisma } from '@prisma/barname-client'
import type { ReportFilters } from './report-query'
import { monthKeyRange } from './report-query'

export interface SettlementCityRow {
  cityId: string
  cityName: string
  gross: number
  commission: number
  net: number
}

export interface SettlementReport {
  /** `null` ⇒ no `SettlementRule` row for this carrier yet (demo seed should always create one,
   * card 2/3) — the page shows an explicit empty state rather than inventing a 0% rule. */
  rule: { percent: number; fixedAmount: number; label: string } | null
  rows: SettlementCityRow[]
}

function buildWhere(carrierId: string, filters: ReportFilters): Prisma.WaybillWhereInput {
  const monthRange = monthKeyRange(filters)
  return scoped<Prisma.WaybillWhereInput>(carrierId, {
    ...(monthRange.gte || monthRange.lte ? { monthKey: monthRange } : {}),
    ...(filters.cityId ? { destBranch: { cityId: filters.cityId } } : {}),
  })
}

export async function getSettlementReport(carrierId: string, filters: ReportFilters): Promise<SettlementReport> {
  // Carrier-wide rule (ت۱۰/ا۲): the schema has one `SettlementRule` row per carrier, not one per
  // city — `findFirst` here, not `findMany`. `createdAt: 'desc'` so a re-seeded/edited rule (not
  // just the original demo one) is the one applied.
  const ruleRow = await db.settlementRule.findFirst({
    where: scoped<Prisma.SettlementRuleWhereInput>(carrierId),
    orderBy: { createdAt: 'desc' },
  })
  if (!ruleRow) return { rule: null, rows: [] }

  const where = buildWhere(carrierId, filters)

  // Gross per destination branch — Prisma `_sum`, not a JS accumulation of `amount`.
  const grouped = await db.waybill.groupBy({
    by: ['destBranchId'],
    where,
    _sum: { amount: true },
  })
  if (grouped.length === 0) return { rule: ruleRow, rows: [] }

  const branchIds = [...new Set(grouped.map((g) => g.destBranchId))]
  const branches = await db.branch.findMany({
    where: { id: { in: branchIds } },
    select: { id: true, cityId: true, city: { select: { name: true } } },
  })
  const branchCity = new Map(branches.map((b) => [b.id, { cityId: b.cityId, cityName: b.city.name }] as const))

  // Branch → city collapse (destBranch.city is the group key, same as the monthly report) — the
  // integer `+=` below adds together Prisma-computed sums, it is not a second row-by-row pass.
  const grossByCity = new Map<string, { cityName: string; gross: number }>()
  for (const g of grouped) {
    const branch = branchCity.get(g.destBranchId)
    if (!branch) continue
    const existing = grossByCity.get(branch.cityId)
    grossByCity.set(branch.cityId, {
      cityName: branch.cityName,
      gross: (existing?.gross ?? 0) + (g._sum.amount ?? 0),
    })
  }

  const rows: SettlementCityRow[] = [...grossByCity.entries()]
    .map(([cityId, { cityName, gross }]) => {
      // One `computeSettlement` call per city, on the final aggregated gross — never per row.
      const settled = computeSettlement({ grossRials: gross, percent: ruleRow.percent, fixedAmount: ruleRow.fixedAmount })
      return { cityId, cityName, gross: settled.gross, commission: settled.commission, net: settled.net }
    })
    .sort((a, b) => a.cityName.localeCompare(b.cityName))

  return { rule: { percent: ruleRow.percent, fixedAmount: ruleRow.fixedAmount, label: ruleRow.label }, rows }
}
