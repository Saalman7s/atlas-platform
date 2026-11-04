/**
 * نگاشت خالص status→action برای reconcile دوره‌ای خریدهای PENDING گیرکرده (ETB-M13 کارت ۱۱) —
 * بدون Prisma/fetch تا بدون mock قابل تست باشد (الگوی `reconcile-normalize.ts`).
 *
 * فضای کد `status` پاسخ inquiry همان فضای callback است (جدول `lib/zibal-status.ts`):
 *  −۱  هنوز روی درگاه در انتظار
 *  ۱/۲ پرداخت‌شده (تأیید‌شده/تأیید‌نشده) ⇒ باید با verify تأیید و نهایی شود
 *  ۳..۱۲ کد نهایی شکست
 */
export type ReconcileAction =
  /** باید verify صدا زده شود و با نتیجه، finalizeSharePurchasePayment اجرا شود. */
  | 'VERIFY_AND_FINALIZE'
  /** کد نهایی شکست — مستقیم FAILED (بدون verify، چیزی برای تأیید نیست). */
  | 'MARK_FAILED'
  /** هنوز روی درگاه؛ هنوز به مهلت نرسیده — تیک بعدی دوباره چک کن. */
  | 'WAIT'
  /** هنوز روی درگاه ولی از مهلت نشست پرداخت گذشته — دیگر امیدی به تکمیل نیست. */
  | 'EXPIRE'

const PAID_INQUIRY_STATUSES = new Set([1, 2])
/** status=-1 یعنی «هنوز روی درگاه» — جدا از همهٔ کدهای نهایی شکست (۳..۱۲ طبق جدول zibal-status.ts). */
const STILL_AT_GATEWAY_STATUS = -1

/**
 * `status` نامعلوم (پاسخ JSON معتبر بود ولی فیلدش نبود/عدد نبود) ⇒ `WAIT` — مثل خطای inquiry،
 * دوباره تلاش در تیک بعدی، هرگز مستقیم FAILED (ممکن است فقط فرمت پاسخ درگاه عوض شده باشد).
 */
export function classifyInquiryStatus(
  status: number | undefined,
  ageMs: number,
  sessionLifetimeMs: number,
): ReconcileAction {
  if (status == null) return 'WAIT'
  if (PAID_INQUIRY_STATUSES.has(status)) return 'VERIFY_AND_FINALIZE'
  if (status === STILL_AT_GATEWAY_STATUS) return ageMs >= sessionLifetimeMs ? 'EXPIRE' : 'WAIT'
  return 'MARK_FAILED'
}
