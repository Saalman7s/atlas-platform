import { db } from '@/lib/db'
import { getBillingPeriodForDate } from './billing-period'

/**
 * برای یک تاریخ فاکتور مشخص، وضعیت دوره‌ی مالی متناظرش را برمی‌گرداند —
 * آیا بسته شده و اگر بله، آیا این ثبت باید به‌عنوان "ثبت دیرهنگام" علامت بخورد.
 */
export async function checkBillingPeriodForInvoice(organizationId: string, invoiceDate: Date) {
  const period = getBillingPeriodForDate(invoiceDate)
  const closure = await db.billingPeriodClosure.findUnique({
    where: { organizationId_periodKey: { organizationId, periodKey: period.key } },
  })
  return { period, closure }
}

/**
 * اگر مدیر در دوره‌ی بسته‌شده فاکتور ثبت می‌کند: needsResync را true می‌کند تا
 * اعلام بشه لیست جدید باید به مالی داده بشه.
 */
export async function markPeriodNeedsResync(organizationId: string, periodKey: string) {
  await db.billingPeriodClosure.update({
    where: { organizationId_periodKey: { organizationId, periodKey } },
    data: { needsResync: true, resyncedAt: null },
  })
}
