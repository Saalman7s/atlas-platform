/**
 * دلیل مسدودی خرید در کارت «سهام من» — تابع خالص، بی وابستگی سرور (کارت client است).
 *
 * `PROFILE_NOT_CONFIRMED` کارت را نمی‌بندد: تأیید عضو مرحلهٔ اول خود دیالوگ خرید است
 * (`buy-shares-dialog.tsx`: خلاصه + چک‌باکس ⇒ `POST /api/shares/confirm-profile` ⇒ خرید). اگر این دلیل
 * دکمهٔ خرید را غیرفعال کند، عضوِ کامل هیچ راهی به دیالوگ ندارد (باگ production ۱۴۰۵/۰۸/۰۹).
 */
import type { ShareEligibilityReason } from './share-eligibility'

export type ShareEligibilityView = { ok: true } | { ok: false; reason: ShareEligibilityReason; message: string }

export function purchaseBlockingReason(eligibility: ShareEligibilityView | undefined) {
  if (!eligibility || eligibility.ok || eligibility.reason === 'PROFILE_NOT_CONFIRMED') return null
  return eligibility
}
