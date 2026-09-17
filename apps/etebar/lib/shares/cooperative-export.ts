/**
 * خروجی اتاق تعاون (SHAREHOLDER_REGISTER.md §۸) — منطق ساخت ردیف‌ها، خالص و تست‌پذیر؛ نوشتن
 * xlsx در endpoint (کتابخانهٔ `xlsx` موجود اپ، الگوی `app/api/supplier-settlement/route.ts`).
 */
import { SHARE_UNIT_PRICE_RIAL, deriveSerialNumber, formatMembershipNumber } from '../utils/shares'
import { getIdentityStatus, type IdentitySnapshotPersonnel } from '../identity/status'
import { getIdentityProblems, type IdentityProblemsPersonnel } from '../identity/identity-problems'
import type { ProfileSubset } from '../utils/personnel-profile'
import { toJalaliBirthDate } from '@atlas/kyc/utils'

export type CooperativeExportPersonnel = IdentitySnapshotPersonnel &
  ProfileSubset & {
    id: string
    firstName: string
    lastName: string
    fatherName: string | null
    idIssuePlace: string | null
    idBookletNumber: string | null
    workPlace: string | null
    registryFirstName: string | null
    registryLastName: string | null
    registryFatherName: string | null
    lastIdentityOutcome?: IdentityProblemsPersonnel['lastIdentityOutcome']
    lastMobileOutcome?: IdentityProblemsPersonnel['lastMobileOutcome']
  }

export interface CooperativeExportShare {
  personnelId: string
  membershipNumber: number
  initialQuantity: number
  quantity: number
  workPlace: string | null
}

/** ستون‌های ۱ تا ۱۵ دقیقاً ترتیب برگهٔ «سهامداران» فایل مرجع؛ ۱۶ تا ۱۹ اضافه (§۸) */
export interface CooperativeExportRow {
  row: number
  serialNumber: string
  membershipNumber: string
  firstName: string
  lastName: string
  nationalCode: string
  idIssuePlace: string
  fatherName: string
  idBookletNumber: string
  birthDate: string
  unitPrice: number
  initialQuantity: number
  quantity: number
  workPlace: string
  mobile: string
  registryFirstName: string
  registryLastName: string
  registryFatherName: string
  verifiedAt: string
}

function baseRow(index: number, personnel: CooperativeExportPersonnel, share: CooperativeExportShare): CooperativeExportRow {
  return {
    row: index,
    serialNumber: deriveSerialNumber(share.membershipNumber),
    membershipNumber: formatMembershipNumber(share.membershipNumber),
    firstName: personnel.firstName,
    lastName: personnel.lastName,
    nationalCode: personnel.identityVerifiedNationalCode ?? personnel.nationalCode ?? '',
    idIssuePlace: personnel.idIssuePlace ?? '',
    fatherName: personnel.fatherName ?? '',
    idBookletNumber: personnel.idBookletNumber ?? '',
    birthDate: personnel.identityVerifiedBirthDate ?? '',
    unitPrice: SHARE_UNIT_PRICE_RIAL,
    initialQuantity: share.initialQuantity,
    quantity: share.quantity,
    workPlace: share.workPlace ?? personnel.workPlace ?? '',
    mobile: personnel.mobileVerifiedNumber ?? '',
    registryFirstName: personnel.registryFirstName ?? '',
    registryLastName: personnel.registryLastName ?? '',
    registryFatherName: personnel.registryFatherName ?? '',
    // جلالی با ارقام لاتین (تاریخ تهران) — مثل «ت ت»؛ ISO برای اتاق تعاون خوانا نیست
    verifiedAt: personnel.identityVerifiedAt ? toJalaliBirthDate(new Date(personnel.identityVerifiedAt)) : '',
  }
}

export interface CooperativeExportEntry {
  personnel: CooperativeExportPersonnel
  share: CooperativeExportShare
}

export interface CooperativeExportResult {
  verified: CooperativeExportRow[]
  needsCorrection: (CooperativeExportRow & { reason: string })[]
}

/**
 * برگهٔ ۱ فقط سهامداران واقعاً آمادهٔ ارسال (VERIFIED + نام ثبت احوال موجود)؛ بقیهٔ سهامدارانِ
 * دارای شمارهٔ عضویت به برگهٔ ۲ می‌روند، حتی اگر `getIdentityStatus` خودش VERIFIED بگوید ولی
 * `registry*` نداشته باشد (احراز قبل از ۸۴۷۱۶۳f6) — یادداشت §۸.
 */
export function buildCooperativeExport(entries: CooperativeExportEntry[]): CooperativeExportResult {
  const sorted = [...entries].sort((a, b) => a.share.membershipNumber - b.share.membershipNumber)

  const verified: CooperativeExportRow[] = []
  const needsCorrection: (CooperativeExportRow & { reason: string })[] = []

  sorted.forEach(({ personnel, share }, i) => {
    const row = baseRow(i + 1, personnel, share)
    const identityStatus = getIdentityStatus(personnel)
    const hasRegistryNames = !!(personnel.registryFirstName && personnel.registryLastName)

    if (identityStatus === 'VERIFIED' && hasRegistryNames) {
      verified.push(row)
      return
    }

    const reason =
      identityStatus === 'VERIFIED' && !hasRegistryNames
        ? 'استعلام مجدد برای دریافت نام ثبت احوال'
        : (getIdentityProblems(personnel).map((p) => p.message).join(' ') || 'نیازمند بررسی')
    needsCorrection.push({ ...row, reason })
  })

  // شمارهٔ ردیف برگهٔ ۲ از نو (مستقل از برگهٔ ۱)
  needsCorrection.forEach((r, i) => (r.row = i + 1))

  return { verified, needsCorrection }
}

export interface AwaitingApprovalRow {
  row: number
  firstName: string
  lastName: string
  nationalCode: string
  mobile: string
  quantity: number
  amountRial: number
  createdAt: string
}

export interface CooperativeExportAwaitingEntry {
  personnel: { firstName: string; lastName: string; nationalCode: string | null; mobile: string | null }
  purchase: { quantity: number; totalAmount: number | string; createdAt: Date | string }
}

/** برگهٔ ۳ «در انتظار تأیید» — فقط برای اطلاع مدیر، به اتاق تعاون ارسال نمی‌شود (§۸) */
export function buildAwaitingApprovalRows(entries: CooperativeExportAwaitingEntry[]): AwaitingApprovalRow[] {
  return entries.map(({ personnel, purchase }, i) => ({
    row: i + 1,
    firstName: personnel.firstName,
    lastName: personnel.lastName,
    nationalCode: personnel.nationalCode ?? '',
    mobile: personnel.mobile ?? '',
    quantity: purchase.quantity,
    amountRial: Number(purchase.totalAmount),
    createdAt: new Date(purchase.createdAt).toISOString(),
  }))
}
