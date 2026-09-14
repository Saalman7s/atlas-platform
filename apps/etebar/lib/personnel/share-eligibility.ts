/**
 * تعیین مجاز بودن خرید سهم (سند IDENTITY_VERIFICATION.md §۶.۳) — یک منبع برای
 * `POST /api/shares/purchase`، `GET /api/shares/me` و UI (فاز ۵).
 *
 * ترتیب: `rosterStatus === LISTED` و `attendanceStatus !== ABSENT` هر دو زیر یک تنظیم
 * (`roster_enforce_share_purchase`) هستند — تا اولین ورود لیست کارکنان، همه `NOT_LISTED`/
 * `PRESENT`اند و این گیت روشن نمی‌شود، وگرنه هیچ‌کس نمی‌تواند بخرد. بعد تکمیل پروفایل، بعد
 * `identityReviewStatus`، بعد snapshot احراز هویت (این دو زیر `identity_mode_share_purchase`).
 */
import { getIdentityModeSharePurchase, getRosterEnforceSharePurchase } from '@/lib/identity/settings'
import { isIdentityCurrent, isMobileCurrent, type IdentitySnapshotPersonnel } from '@/lib/identity/status'
import { isProfileComplete, type ProfileSubset } from '@/lib/utils/personnel-profile'

export type ShareEligibilityReason =
  | 'NOT_IN_LATEST_ROSTER'
  | 'ABSENT'
  | 'PROFILE_INCOMPLETE'
  | 'IDENTITY_UNVERIFIED'
  | 'IDENTITY_NEEDS_REVIEW'

export type ShareEligibility = { ok: true } | { ok: false; reason: ShareEligibilityReason }

export type ShareEligibilityPersonnel = IdentitySnapshotPersonnel &
  ProfileSubset & {
    rosterStatus: 'NOT_LISTED' | 'LISTED' | 'REMOVED'
    attendanceStatus: 'PRESENT' | 'ABSENT' | 'ON_MISSION'
  }

export async function getShareEligibility(personnel: ShareEligibilityPersonnel): Promise<ShareEligibility> {
  const rosterEnforced = await getRosterEnforceSharePurchase()
  if (rosterEnforced) {
    if (personnel.rosterStatus !== 'LISTED') return { ok: false, reason: 'NOT_IN_LATEST_ROSTER' }
    if (personnel.attendanceStatus === 'ABSENT') return { ok: false, reason: 'ABSENT' }
  }

  if (!isProfileComplete(personnel)) return { ok: false, reason: 'PROFILE_INCOMPLETE' }

  const identityMode = await getIdentityModeSharePurchase()
  if (identityMode !== 'off') {
    if (personnel.identityReviewStatus === 'NEEDS_REVIEW') return { ok: false, reason: 'IDENTITY_NEEDS_REVIEW' }
    if (identityMode === 'enforce' && !(isIdentityCurrent(personnel) && isMobileCurrent(personnel))) {
      return { ok: false, reason: 'IDENTITY_UNVERIFIED' }
    }
  }

  return { ok: true }
}
