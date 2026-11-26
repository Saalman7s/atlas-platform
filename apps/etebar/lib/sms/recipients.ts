// lib/sms/recipients.ts
//
// Recipient resolution for SMS campaigns (ETB-M28 DESIGN_SUMMARY.md §۴) — "fully flexible"
// selection: three modes in one shape (`FILTER` / `MANUAL` / `UNION`). Unconditional guards
// always apply: `deletedAt: null`, `mobile: { not: null }`, the org scope from `getOrgFilter`,
// and `smsOptOut: false`. The opt-out exclusion is unconditional here (campaigns) — transactional
// senders (card 04: OTP, purchase/registration confirmations) never consult it.
//
// Filter fields reuse the exact helpers `apps/etebar/app/api/personnel/route.ts:51-63` composes
// with (`rosterFilterWhere` / `attendanceFilterWhere` / `identityFilterWhere` /
// `mergeSearchOr(buildPersonFieldsOr(...))`) — no filter semantics are re-derived here.
//
// Group presets (`SHAREHOLDERS` / `SHAREHOLDERS_PENDING` / `PROFILE_UNCONFIRMED`) resolve to a
// `personnelId` list first: `Share` has no Prisma relation to `Personnel`, only a `personnelId`
// scalar (see the comment at `apps/etebar/app/api/shares/route.ts:50-53`). Two queries, then
// intersect by id — never a nested `where`.
import {
  db,
  EmploymentStatus,
  EmploymentType,
  Gender,
  PermanentType,
  PersonnelStatus,
  RegistrationApprovalStatus,
} from '@/lib/db'
import { getOrgFilter } from '@/lib/api-helpers'
import { buildPersonFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'
import { attendanceFilterWhere, rosterFilterWhere } from '@/lib/personnel/roster-display'
import { identityFilterWhere } from '@/lib/personnel/identity-display'

export type RecipientSelectionMode = 'FILTER' | 'MANUAL' | 'UNION'

export type RecipientGroup = 'SHAREHOLDERS' | 'SHAREHOLDERS_PENDING' | 'PROFILE_UNCONFIRMED'

/** هر فیلد دقیقاً همان‌هاست که DESIGN_SUMMARY.md §۴ برشمرده؛ هیچ فیلدی ساخته نشده. */
export interface RecipientFilterInput {
  search?: string
  status?: string
  employmentType?: string
  permanentType?: string
  employmentStatus?: string
  organizationalUnitId?: string
  workCity?: string
  gender?: string
  roster?: string
  attendance?: string
  identity?: string
  registrationApprovalStatus?: string
  contractorName?: string
  group?: RecipientGroup
}

export interface RecipientSelectionInput {
  mode: RecipientSelectionMode
  filter?: RecipientFilterInput
  personnelIds?: string[]
}

export type OrgScopeUser = { role: string; organizationId?: string | null }

export interface ResolvedRecipient {
  personnelId: string
  mobile: string
  fullName: string
}

const RECIPIENT_SELECT = { id: true, firstName: true, lastName: true, mobile: true } as const
type RecipientRow = { id: string; firstName: string; lastName: string; mobile: string | null }

function isEnumValue<T extends Record<string, string>>(e: T, value: string | undefined): value is T[keyof T] {
  return !!value && Object.values(e).includes(value)
}

/**
 * Prisma `where` for `Personnel` recipients — the unconditional guards plus whichever `FILTER`
 * fields are present. Unknown/invalid filter values are simply not applied (never 500) because
 * every branch below validates its own value against the schema enum or an explicit field check.
 */
export function buildRecipientWhere(filter: RecipientFilterInput | undefined, user: OrgScopeUser): Record<string, unknown> {
  const organizationId = getOrgFilter(user)
  const f = filter ?? {}
  return {
    ...(organizationId ? { organizationId } : {}),
    deletedAt: null,
    mobile: { not: null },
    smsOptOut: false,
    ...(mergeSearchOr(buildPersonFieldsOr(f.search ?? '')) ?? {}),
    ...(isEnumValue(PersonnelStatus, f.status) ? { status: f.status } : {}),
    ...(isEnumValue(EmploymentType, f.employmentType) ? { employmentType: f.employmentType } : {}),
    ...(isEnumValue(PermanentType, f.permanentType) ? { permanentType: f.permanentType } : {}),
    ...(isEnumValue(EmploymentStatus, f.employmentStatus) ? { employmentStatus: f.employmentStatus } : {}),
    ...(f.organizationalUnitId ? { organizationalUnitId: f.organizationalUnitId } : {}),
    ...(f.workCity ? { workCity: { contains: f.workCity, mode: 'insensitive' as const } } : {}),
    ...(isEnumValue(Gender, f.gender) ? { gender: f.gender } : {}),
    ...rosterFilterWhere(f.roster),
    ...attendanceFilterWhere(f.attendance),
    ...identityFilterWhere(f.identity),
    ...(isEnumValue(RegistrationApprovalStatus, f.registrationApprovalStatus)
      ? { registrationApprovalStatus: f.registrationApprovalStatus }
      : {}),
    ...(f.contractorName ? { contractorName: { contains: f.contractorName, mode: 'insensitive' as const } } : {}),
  }
}

/**
 * گروه‌های سهامداری دو پرس‌وجو هستند (`Share` رابطهٔ Prisma به `Personnel` ندارد)؛
 * `PROFILE_UNCONFIRMED` مستقیم روی `Personnel.profileConfirmedAt` است.
 */
export async function resolveGroupPersonnelIds(
  group: RecipientGroup | undefined,
  organizationId: string | null,
): Promise<string[] | null> {
  if (!group) return null
  if (group === 'PROFILE_UNCONFIRMED') {
    const rows = await db.personnel.findMany({
      where: { ...(organizationId ? { organizationId } : {}), deletedAt: null, profileConfirmedAt: null },
      select: { id: true },
    })
    return rows.map((r) => r.id)
  }
  const shares = await db.share.findMany({
    where: {
      ...(organizationId ? { organizationId } : {}),
      membershipNumber: group === 'SHAREHOLDERS' ? { not: null } : null,
    },
    select: { personnelId: true },
  })
  return shares.map((s) => s.personnelId)
}

function toResolved(rows: RecipientRow[]): ResolvedRecipient[] {
  return rows
    .filter((r): r is RecipientRow & { mobile: string } => !!r.mobile)
    .map((r) => ({ personnelId: r.id, mobile: r.mobile, fullName: `${r.firstName} ${r.lastName}`.trim() }))
}

/** حذف تکراری بر مبنای شمارهٔ موبایل (نه شناسهٔ پرسنل) — `@@unique([campaignId, mobile])` فقط پشتیبان است. */
export function dedupeByMobile(rows: ResolvedRecipient[]): ResolvedRecipient[] {
  const seen = new Set<string>()
  const result: ResolvedRecipient[] = []
  for (const r of rows) {
    if (seen.has(r.mobile)) continue
    seen.add(r.mobile)
    result.push(r)
  }
  return result
}

/**
 * گیرندگان نهایی یک انتخاب — `FILTER` / `MANUAL` / `UNION`. `UNION` = نتیجهٔ فیلتر ∪ شناسه‌های
 * دستی؛ حذف تکراری همیشه بر مبنای موبایل، بعد از ادغام.
 */
export async function resolveRecipients(
  input: RecipientSelectionInput,
  user: OrgScopeUser,
): Promise<ResolvedRecipient[]> {
  const organizationId = getOrgFilter(user)
  const groupIds = await resolveGroupPersonnelIds(input.filter?.group, organizationId)

  let filterRows: RecipientRow[] = []
  if (input.mode === 'FILTER' || input.mode === 'UNION') {
    const where = buildRecipientWhere(input.filter, user)
    const scopedWhere = groupIds ? { ...where, id: { in: groupIds } } : where
    filterRows = await db.personnel.findMany({ where: scopedWhere, select: RECIPIENT_SELECT })
  }

  let manualRows: RecipientRow[] = []
  const manualIds = input.personnelIds ?? []
  if ((input.mode === 'MANUAL' || input.mode === 'UNION') && manualIds.length) {
    manualRows = await db.personnel.findMany({
      where: {
        id: { in: manualIds },
        ...(organizationId ? { organizationId } : {}),
        deletedAt: null,
        mobile: { not: null },
        smsOptOut: false,
      },
      select: RECIPIENT_SELECT,
    })
  }

  return dedupeByMobile(toResolved([...filterRows, ...manualRows]))
}
