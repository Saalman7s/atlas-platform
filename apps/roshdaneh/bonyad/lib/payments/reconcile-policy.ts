/**
 * نگاشت خالص status → action برای reconcile پرداخت‌های PENDING گیرکرده
 * (الگو: apps/etebar/lib/shares/zibal-reconcile-policy.ts) — بدون Prisma/fetch تا ساده تست شود.
 *
 * فضای کد `status` پاسخ inquiry همان فضای callback است:
 *  −۱  هنوز روی درگاه در انتظار
 *  ۱/۲ پرداخت‌شده ⇒ باید با verify تایید و نهایی شود
 *  ۳..۱۲ کد نهایی شکست
 */
export type ReconcileAction = 'VERIFY_AND_FINALIZE' | 'MARK_FAILED' | 'WAIT'

const PAID_STATUSES = new Set([1, 2])
const STILL_AT_GATEWAY = -1

export function classifyInquiryStatus(
  status: number | undefined,
  ageMs: number,
  sessionLifetimeMs: number,
): ReconcileAction {
  if (status == null) return 'WAIT'
  if (PAID_STATUSES.has(status)) return 'VERIFY_AND_FINALIZE'
  if (status === STILL_AT_GATEWAY) return ageMs >= sessionLifetimeMs ? 'MARK_FAILED' : 'WAIT'
  return Number.isInteger(status) && status >= 3 && status <= 12 ? 'MARK_FAILED' : 'WAIT'
}
