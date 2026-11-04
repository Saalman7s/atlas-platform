import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireSession, toDecimalString } from '@/lib/api-helpers'
import { buildPersonFieldsOr, mergeSearchOr } from '@/lib/search/prisma-search'
import { SHARE_UNIT_PRICE_RIAL } from '@/lib/utils/shares'
import { identityFilterWhere } from '@/lib/personnel/identity-display'
import { getIdentityStatus, type IdentitySnapshotPersonnel, type IdentityStatus } from '@/lib/identity/status'
import { PROFILE_REQUIRED_FIELDS, getMissingProfileFields, type ProfileRequiredField } from '@/lib/utils/personnel-profile'
import { isProfileConfirmed } from '@/lib/personnel/profile-confirmation'
import { toLatinDigits } from '@atlas/kyc/utils'

const FULL_ACCESS_ROLES = ['SUPER_ADMIN', 'ADMIN', 'OPERATOR', 'ORGANIZATION_ADMIN']

const SORTABLE_FIELDS = new Set(['quantity', 'createdAt', 'membershipNumber', 'identityStatus'])

/** ترتیب سورت «احراز هویت»: احرازشده، نیازمند بررسی، احرازنشده (صعودی) */
const IDENTITY_RANK: Record<IdentityStatus, number> = { VERIFIED: 0, NEEDS_REVIEW: 1, UNVERIFIED: 2 }

/** هر فیلد الزامی پروفایل پرشده است (null/خالی نه) — هم‌معنی `isProfileComplete` */
const PROFILE_FIELD_KEYS = Object.keys(PROFILE_REQUIRED_FIELDS) as ProfileRequiredField[]
const profileFilledWhere = () =>
  PROFILE_FIELD_KEYS.map((f) => (f === 'birthDate' ? { birthDate: { not: null } } : { AND: [{ [f]: { not: null } }, { [f]: { not: '' } }] }))

const PERSONNEL_SELECT = {
  id: true, firstName: true, lastName: true, personnelCode: true,
  nationalCode: true, birthDate: true, mobile: true,
  identityVerifiedAt: true, identityVerifiedNationalCode: true, identityVerifiedBirthDate: true,
  mobileVerifiedAt: true, mobileVerifiedNumber: true, mobileVerifiedNationalCode: true,
  identityReviewStatus: true,
  // dashboard-polish D: ستون‌های تکمیلی و پروفایل سهامدار
  fatherName: true, idBookletNumber: true, idIssuePlace: true, workPlace: true, address: true,
  province: true, city: true, postalCode: true, emergencyPhone: true, phone: true, email: true,
  idBookletImageUrl: true, nationalCardImageUrl: true,
  profileConfirmedAt: true, profileConfirmedHash: true,
} as const

/**
 * GET /api/shares
 * لیست صفحه‌بندی‌شده‌ی سهامداران — فقط مدیر
 */
export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FULL_ACCESS_ROLES.includes(user.role)) return jsonError('دسترسی غیرمجاز', 403)
  const organizationId = getOrgFilter(user)

  const sp = req.nextUrl.searchParams
  const page = parseInt(sp.get('page') ?? '1')
  const limit = parseInt(sp.get('limit') ?? '20')
  const search = sp.get('search') ?? ''
  const sortByRaw = sp.get('sortBy') ?? 'quantity'
  const sortBy = SORTABLE_FIELDS.has(sortByRaw) ? sortByRaw : 'quantity'
  const sortOrder = sp.get('sortOrder') === 'asc' ? 'asc' : 'desc'

  // Share has no Prisma relation to Personnel (only a personnelId scalar), so
  // name/code search — and the «احراز هویت» filter (§۷.۷) — has to resolve matching
  // personnel IDs first, then intersect them if both are active.
  let personnelIdFilter: string[] | null = null
  // جستجو با موبایل هم؛ رقم فارسی/عربی به لاتین تبدیل می‌شود (نام فارسی بی‌تأثیر)
  const personSearchOr = mergeSearchOr(buildPersonFieldsOr(toLatinDigits(search), ['personnelCode', 'nationalCode', 'pxdCode', 'mobile']))
  if (personSearchOr) {
    const matches = await db.personnel.findMany({
      where: { ...(organizationId ? { organizationId } : {}), ...personSearchOr },
      select: { id: true },
    })
    personnelIdFilter = matches.map((p) => p.id)
  }

  // فیلترهای مبتنی بر ستون Personnel — همه با AND کنار هم (کلید NOT/OR با هم نمی‌خورند)
  const identity = sp.get('identity')
  const profileComplete = sp.get('profileComplete') // 'yes' | 'no'
  const profileConfirmedParam = sp.get('profileConfirmed') // 'yes' | 'no'
  const provinceFilter = sp.get('province')
  const cityFilter = sp.get('city')
  const workPlaceFilter = sp.get('workPlace')
  const personnelConds: Record<string, unknown>[] = []
  const identityWhere = identityFilterWhere(identity)
  if (Object.keys(identityWhere).length > 0) personnelConds.push(identityWhere)
  if (profileComplete === 'yes') personnelConds.push({ AND: profileFilledWhere() })
  if (profileComplete === 'no') personnelConds.push({ NOT: { AND: profileFilledWhere() } })
  if (provinceFilter) personnelConds.push({ province: provinceFilter })
  if (cityFilter) personnelConds.push({ city: cityFilter })

  // «تأیید پروفایل» اثر انگشت sha256 است نه ستون — فقط وقتی فیلتر فعال است در حافظه محاسبه می‌شود
  const needsConfirmedCheck = profileConfirmedParam === 'yes' || profileConfirmedParam === 'no'
  if (personnelConds.length > 0 || needsConfirmedCheck) {
    const matches = await db.personnel.findMany({
      where: { ...(organizationId ? { organizationId } : {}), ...(personnelConds.length ? { AND: personnelConds } : {}) },
      select: needsConfirmedCheck ? PERSONNEL_SELECT : { id: true },
    })
    const kept = needsConfirmedCheck
      ? matches.filter((p) => isProfileConfirmed(p as never) === (profileConfirmedParam === 'yes'))
      : matches
    const ids = new Set(kept.map((p) => p.id))
    personnelIdFilter = personnelIdFilter ? personnelIdFilter.filter((id) => ids.has(id)) : [...ids]
  }

  const where = {
    ...(organizationId ? { organizationId } : {}),
    quantity: { gt: 0 },
    ...(personnelIdFilter ? { personnelId: { in: personnelIdFilter } } : {}),
    ...(workPlaceFilter ? { workPlace: workPlaceFilter } : {}),
  }

  type PersonnelRow = Awaited<ReturnType<typeof loadPersonnel>>[number]
  async function loadPersonnel(ids: string[]) {
    return db.personnel.findMany({ where: { id: { in: ids } }, select: PERSONNEL_SELECT })
  }

  let shares: Awaited<ReturnType<typeof db.share.findMany>>
  let total: number
  let personnel: PersonnelRow[]

  if (sortBy === 'identityStatus') {
    // احراز هویت ستون نیست (از snapshot محاسبه می‌شود) و Share رابطه‌ی Prisma با Personnel ندارد ⇒
    // سورت سراسری در حافظه، سپس صفحه‌بندی. تعداد سهامداران محدود است.
    const all = await db.share.findMany({
      where,
      orderBy: [{ membershipNumber: { sort: 'asc', nulls: 'last' } }],
    })
    const allPersonnel = await loadPersonnel(all.map((s) => s.personnelId))
    const rank = new Map(allPersonnel.map((p) => [p.id, IDENTITY_RANK[getIdentityStatus(p as IdentitySnapshotPersonnel)]]))
    const dir = sortOrder === 'asc' ? 1 : -1
    const sorted = all
      .map((sh, i) => ({ sh, i }))
      .sort((x, y) => ((rank.get(x.sh.personnelId) ?? 2) - (rank.get(y.sh.personnelId) ?? 2)) * dir || x.i - y.i)
      .map((x) => x.sh)
    total = sorted.length
    shares = sorted.slice((page - 1) * limit, page * limit)
    const pageIds = new Set(shares.map((s) => s.personnelId))
    personnel = allPersonnel.filter((p) => pageIds.has(p.id))
  } else {
    ;[shares, total] = await Promise.all([
      db.share.findMany({
        where,
        // membershipNumber از تهی صعودی مرتب نمی‌شود؛ سهامداران بدون شماره (در انتظار تأیید) انتهای لیست بمانند
        orderBy:
          sortBy === 'membershipNumber'
            ? [{ membershipNumber: { sort: sortOrder, nulls: 'last' } }]
            : { [sortBy]: sortOrder },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.share.count({ where }),
    ])
    personnel = await loadPersonnel(shares.map((s) => s.personnelId))
  }
  const personnelMap = new Map(personnel.map((p) => [p.id, p]))

  // شناسهٔ آخرین خرید PAID/زیبال برای هر سهم — برای دکمهٔ دانلود فیش در جدول سهامداران (card 10)
  const paidReceiptPurchases = await db.sharePurchase.findMany({
    where: {
      shareId: { in: shares.map((s) => s.id) },
      status: 'PAID',
      paymentMethod: 'ZIBAL',
      quantity: { gt: 0 },
      NOT: { trackId: { endsWith: ':fee' } },
    },
    select: { id: true, shareId: true },
    orderBy: { paidAt: { sort: 'desc', nulls: 'last' } },
  })
  const latestPaidReceiptByShare = new Map<string, string>()
  for (const p of paidReceiptPurchases) {
    if (!latestPaidReceiptByShare.has(p.shareId)) {
      latestPaidReceiptByShare.set(p.shareId, p.id)
    }
  }

  // گزینه‌های فیلتر «محل خدمت» از خود دادهٔ سهامداران (همین سازمان)
  const workPlaceGroups = await db.share.groupBy({
    by: ['workPlace'],
    where: { ...(organizationId ? { organizationId } : {}), quantity: { gt: 0 }, workPlace: { not: null } },
  })
  const workPlaces = workPlaceGroups.map((g) => g.workPlace).filter((w): w is string => !!w && w.trim() !== '').sort((a, b) => a.localeCompare(b, 'fa'))

  const items = shares.map((s) => {
    const p = personnelMap.get(s.personnelId) ?? null
    return {
      id: s.id,
      personnelId: s.personnelId,
      personnel: p ? { firstName: p.firstName, lastName: p.lastName, personnelCode: p.personnelCode } : null,
      profile: p
        ? {
            nationalCode: p.nationalCode, mobile: p.mobile, phone: p.phone, email: p.email,
            fatherName: p.fatherName, birthDate: p.birthDate, idBookletNumber: p.idBookletNumber, idIssuePlace: p.idIssuePlace,
            workPlace: p.workPlace, province: p.province, city: p.city, address: p.address, postalCode: p.postalCode,
            emergencyPhone: p.emergencyPhone, idBookletImageUrl: p.idBookletImageUrl, nationalCardImageUrl: p.nationalCardImageUrl,
            missingFields: getMissingProfileFields(p),
            profileComplete: getMissingProfileFields(p).length === 0,
            profileConfirmed: isProfileConfirmed(p),
          }
        : null,
      quantity: s.quantity,
      totalValue: toDecimalString(s.quantity * SHARE_UNIT_PRICE_RIAL),
      createdAt: s.createdAt,
      identityStatus: p ? getIdentityStatus(p as IdentitySnapshotPersonnel) : 'UNVERIFIED',
      // §۶ تب «سهامداران»: شمارهٔ عضویت + ویرایش محل خدمت/سهام اولیه
      membershipNumber: s.membershipNumber,
      workPlace: s.workPlace,
      initialQuantity: toDecimalString(s.initialQuantity),
      // card 10: دکمهٔ دانلود فیش برای ردیف‌هایی که خرید PAID/زیبال دارند
      latestPaidReceiptPurchaseId: latestPaidReceiptByShare.get(s.id) ?? null,
    }
  })

  return NextResponse.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      facets: { workPlaces },
    },
  })
}
