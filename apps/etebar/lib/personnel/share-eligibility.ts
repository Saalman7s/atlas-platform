/**
 * تعیین مجاز بودن خرید سهم (سند IDENTITY_VERIFICATION.md §۶.۳) — یک منبع برای
 * `POST /api/shares/purchase`، `GET /api/shares/me` و UI (فاز ۵).
 *
 * ترتیب: `rosterStatus === LISTED` و `attendanceStatus !== ABSENT` هر دو زیر یک تنظیم
 * (`roster_enforce_share_purchase`) هستند — تا اولین ورود لیست کارکنان، همه `NOT_LISTED`/
 * `PRESENT`اند و این گیت روشن نمی‌شود، وگرنه هیچ‌کس نمی‌تواند بخرد. بعد تکمیل پروفایل، بعد
 * `identityReviewStatus` و snapshot احراز هویت، و آخر تأیید پروفایل توسط خود عضو (my-shares-v2).
 *
 * my-shares-v2 PACK §۱.۴: احراز کامل زحل برای خرید **همیشه** الزامی است — دیگر زیر
 * `identity_mode_share_purchase` نیست (آن تنظیم فقط استعلام‌های پشت‌صحنه را کنترل می‌کند).
 */
import { getRosterEnforceSharePurchase } from '@/lib/identity/settings'
import { isIdentityCurrent, isMobileCurrent, type IdentitySnapshotPersonnel } from '@/lib/identity/status'
import { isProfileConfirmed, type ProfileConfirmationPersonnel } from '@/lib/personnel/profile-confirmation'
import { isProfileComplete, type ProfileSubset } from '@/lib/utils/personnel-profile'

export type ShareEligibilityReason =
  | 'NOT_IN_LATEST_ROSTER'
  | 'ABSENT'
  | 'PROFILE_INCOMPLETE'
  | 'IDENTITY_UNVERIFIED'
  | 'IDENTITY_NEEDS_REVIEW'
  | 'PROFILE_NOT_CONFIRMED'

export type ShareEligibility = { ok: true } | { ok: false; reason: ShareEligibilityReason }

export type ShareEligibilityPersonnel = IdentitySnapshotPersonnel &
  ProfileSubset &
  ProfileConfirmationPersonnel & {
    rosterStatus: 'NOT_LISTED' | 'LISTED' | 'REMOVED'
    attendanceStatus: 'PRESENT' | 'ABSENT' | 'ON_MISSION'
    /** ثبت‌نام خودکار خارج از فهرست (registerOffRosterPersonnel) — optional تا Prisma کلاینت بازتولید شود */
    selfRegisteredOffRoster?: boolean | null
    /** وضعیت تأیید ثبت‌نام توسط مدیر — optional تا Prisma کلاینت بازتولید شود */
    registrationApprovalStatus?: 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED' | null
  }

/**
 * آیا این عضو از گیت رُستر معاف است؟
 * تأیید صریح مدیر (`registrationApprovalStatus=APPROVED`) جای حضور در رُستر را می‌گیرد —
 * هم برای اعضای خارج از فهرست که خودشان ثبت‌نام کرده‌اند (`selfRegisteredOffRoster=true`)
 * و هم برای اعضایی که مدیر مستقیماً ساخته (`selfRegisteredOffRoster=false` ولی APPROVED).
 * rosterStatus را دستکاری نمی‌کنیم چون import بعدی آن را بازنویسی می‌کند؛
 * registrationApprovalStatus هیچ‌گاه توسط roster import عوض نمی‌شود.
 */
function isExemptFromRosterGate(personnel: ShareEligibilityPersonnel): boolean {
  return personnel.registrationApprovalStatus === 'APPROVED'
}

// requireConfirmation: false فقط برای تأیید مدیر پس از پرداخت — تأیید عضو گیت شروع پرداخت است،
// و ویرایش پروفایل پس از پرداخت نباید تأیید خرید پرداخت‌شده را قفل کند.
export async function getShareEligibility(
  personnel: ShareEligibilityPersonnel,
  { requireConfirmation = true }: { requireConfirmation?: boolean } = {},
): Promise<ShareEligibility> {
  const rosterEnforced = await getRosterEnforceSharePurchase()
  if (rosterEnforced && !isExemptFromRosterGate(personnel)) {
    if (personnel.rosterStatus !== 'LISTED') return { ok: false, reason: 'NOT_IN_LATEST_ROSTER' }
    if (personnel.attendanceStatus === 'ABSENT') return { ok: false, reason: 'ABSENT' }
  }

  if (!isProfileComplete(personnel)) return { ok: false, reason: 'PROFILE_INCOMPLETE' }

  if (personnel.identityReviewStatus === 'NEEDS_REVIEW') return { ok: false, reason: 'IDENTITY_NEEDS_REVIEW' }
  if (!(isIdentityCurrent(personnel) && isMobileCurrent(personnel))) return { ok: false, reason: 'IDENTITY_UNVERIFIED' }

  if (requireConfirmation && !isProfileConfirmed(personnel)) return { ok: false, reason: 'PROFILE_NOT_CONFIRMED' }

  return { ok: true }
}
