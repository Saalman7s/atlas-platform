// New (ت۹ HQ_EXPERT/ISSUER boundary + card 8's "the `where` is built in the server query, never in
// the table render"). Kept as a pure module next to the page (rule 3) so the whole role/filter
// boundary is one readable function instead of being spread over a server component — and so the
// ISSUER city restriction cannot be forgotten by a later caller: `buildWaybillWhere` takes
// `restrictToCityId` as a **required** argument, `null` meaning "all cities, caller checked".
import type { FreightMode, Prisma, WaybillStatus } from '@prisma/barname-client'
import { normalizePersianText, toLatinDigits } from '@atlas/persian-text'
import { scoped } from '@/lib/server/tenant'
import { WAYBILL_STATUS_ORDER } from './waybill-labels'

export const WAYBILL_PAGE_SIZES = [10, 25, 50, 100] as const
const DEFAULT_PAGE_SIZE = 25

export type WaybillSortKey = 'issuedAt' | 'number' | 'amount' | 'pieces' | 'status'
const SORT_KEYS: readonly WaybillSortKey[] = ['issuedAt', 'number', 'amount', 'pieces', 'status']

export interface WaybillListQuery {
  search: string
  status: WaybillStatus | ''
  origin: string
  dest: string
  mode: FreightMode | ''
  /** Gregorian `YYYY-MM-DD` — that is what `JalaliDatePicker` emits (`jalali-date-picker.tsx:88`) */
  from: string
  to: string
  page: number
  pageSize: number
  sort: WaybillSortKey
  dir: 'asc' | 'desc'
}

export type RawSearchParams = Record<string, string | string[] | undefined>

function one(raw: RawSearchParams, key: string): string {
  const value = raw[key]
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? ''
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/**
 * Reads the whole list state off the URL. Everything is validated against the schema's own
 * vocabulary — an unknown `?status=FOO` or `?pageSize=5000` is dropped, not passed to Prisma,
 * so a hand-edited URL can neither crash the page nor dodge the paging cap on a ~۱۶k-row table.
 */
export function parseWaybillSearchParams(raw: RawSearchParams): WaybillListQuery {
  const status = one(raw, 'status')
  const mode = one(raw, 'mode')
  const sort = one(raw, 'sort')
  const from = one(raw, 'from')
  const to = one(raw, 'to')
  const pageSize = Number(one(raw, 'pageSize'))
  const page = Number(one(raw, 'page'))

  return {
    search: one(raw, 'search'),
    status: (WAYBILL_STATUS_ORDER as readonly string[]).includes(status) ? (status as WaybillStatus) : '',
    origin: one(raw, 'origin'),
    dest: one(raw, 'dest'),
    mode: mode === 'PREPAID' || mode === 'COLLECT' ? (mode as FreightMode) : '',
    from: ISO_DATE.test(from) ? from : '',
    to: ISO_DATE.test(to) ? to : '',
    page: Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1,
    pageSize: (WAYBILL_PAGE_SIZES as readonly number[]).includes(pageSize) ? pageSize : DEFAULT_PAGE_SIZE,
    sort: (SORT_KEYS as readonly string[]).includes(sort) ? (sort as WaybillSortKey) : 'issuedAt',
    dir: one(raw, 'dir') === 'asc' ? 'asc' : 'desc',
  }
}

/**
 * Persian/Arabic normalisation of the typed term, **before** it reaches Prisma.
 *
 * `normalizePersianText` folds Arabic letters onto Persian ones and Arabic-Indic digits onto
 * Persian ones; `toLatinDigits` then takes digits down to Latin, because `Waybill.number`
 * (`۰۲۱-۱۷` → `021-17`, `lib/server/numbering.ts:21`) and the phone columns are stored with Latin
 * digits. So «کاشانی» typed with an Arabic ی and a number typed with Persian digits both match.
 *
 * The second variant re-Arabicises the letters: rows seeded or imported from a customer file may
 * themselves hold the Arabic forms, and `contains` has no character folding of its own, so a
 * one-direction normalisation would silently miss exactly those rows. Two bounded variants, not a
 * combinatorial expansion of every letter position.
 */
export function searchVariants(raw: string): string[] {
  const term = toLatinDigits(normalizePersianText(raw))
  if (!term) return []
  const arabicised = term.replace(/ی/g, 'ي').replace(/ک/g, 'ك')
  return arabicised === term ? [term] : [term, arabicised]
}

function searchClause(raw: string): Prisma.WaybillWhereInput[] {
  return searchVariants(raw).flatMap((term) => {
    const contains = { contains: term, mode: 'insensitive' as const }
    return [
      { number: contains },
      { senderName: contains },
      { receiverName: contains },
      { senderPhone: contains },
      { receiverPhone: contains },
      { cargoDescription: contains },
    ]
  })
}

/**
 * Tehran-local day boundaries. `issuedAt` is stored as UTC (ت۸) while the picker hands back a
 * Jalali day the user saw in Tehran time, so a naive `new Date('YYYY-MM-DD')` (parsed as UTC
 * midnight) would drop the first ۳:۳۰ of the start day and keep ۳:۳۰ of the day after the end.
 */
const TEHRAN_OFFSET = '+03:30'

export function buildWaybillWhere(
  carrierId: string,
  query: WaybillListQuery,
  /**
   * `null` = every city (SYSTEM_ADMIN / HQ_EXPERT, i.e. `can(role, 'waybill:view-other-cities')`).
   * A string = only waybills issued in that city (ISSUER, §ت۹ «بارنامه‌ی شهرهای دیگر را نمی‌بیند»).
   * An empty string is intentionally allowed and matches nothing — an ISSUER with no branch sees
   * no rows rather than all of them.
   */
  restrictToCityId: string | null,
): Prisma.WaybillWhereInput {
  const and: Prisma.WaybillWhereInput[] = []

  if (restrictToCityId !== null) {
    and.push({ originBranch: { cityId: restrictToCityId } })
  }
  if (query.status) and.push({ status: query.status })
  if (query.mode) and.push({ freightMode: query.mode })
  if (query.origin) and.push({ originBranch: { cityId: query.origin } })
  if (query.dest) and.push({ destBranch: { cityId: query.dest } })
  if (query.from) and.push({ issuedAt: { gte: new Date(`${query.from}T00:00:00${TEHRAN_OFFSET}`) } })
  if (query.to) and.push({ issuedAt: { lte: new Date(`${query.to}T23:59:59.999${TEHRAN_OFFSET}`) } })

  const or = searchClause(query.search)
  if (or.length > 0) and.push({ OR: or })

  // Every query carrier-scoped (ت۱) — `scoped()` is the only place `carrierId` is set.
  return scoped<Prisma.WaybillWhereInput>(carrierId, and.length > 0 ? { AND: and } : {})
}

export function buildWaybillOrderBy(query: WaybillListQuery): Prisma.WaybillOrderByWithRelationInput[] {
  // `id` as a tiebreaker: without it, two rows with the same `issuedAt` can swap places between
  // page ۱ and page ۲ of the same scan and a row is then shown twice or not at all.
  return [{ [query.sort]: query.dir } as Prisma.WaybillOrderByWithRelationInput, { id: 'desc' }]
}
