// فاز ۲۴ کارت ۶ (docs/bazaar/features/accounting-suite.md بخش ۲-۲؛ تصمیم‌ها در
// docs/bazaar/tasks/phase-24/PACK.md، ت۱۰) — دورهٔ مالی جلالی به‌ازای دفتر.
//
// ⚠️ این صفحه فقط «تعریف و افتتاح دوره» است. بستن حساب‌های موقت/سند اختتامیه گام ۸ است
// و برگشت‌پذیر بودنش یک تاریخچه است نه یک فلگ — هیچ دکمه‌ای این‌جا status را عوض نمی‌کند.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon, EmptyState } from '@atlas/ui'
import { getBookSetFilter, type ApiUser } from '@/lib/api-helpers'
import { FiscalYearManager } from './components/fiscal-year-manager'

export const metadata = { title: 'دورهٔ مالی | بازار' }

export default async function FiscalYearPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  // «مهم #۲» کارت ۶: دورهٔ مالی بی‌دفتر معنا ندارد — اگر سازمان هنوز دفتری نساخته،
  // صفحه راهنمایی می‌کند، نه خطا و نه فرم خالی.
  const bookSetId = await getBookSetFilter(session.user as unknown as ApiUser)

  return (
    <PageShell
      title="دورهٔ مالی و بستن حساب‌ها"
      description="دورهٔ مالی جلالی به‌ازای دفتر فعال — تعریف، افتتاح و انتخاب دورهٔ جاری"
    >
      {!bookSetId ? (
        <EmptyState
          title="این سازمان هنوز دفتری ندارد"
          description="دورهٔ مالی به‌ازای دفتر (رسمی/غیررسمی) تعریف می‌شود — ابتدا یک دفتر بسازید، بعد دورهٔ مالی‌اش را."
          actionLabel="رفتن به دفاتر"
          actionHref="/accounting/books"
        />
      ) : (
        <FiscalYearManager />
      )}

      <ComingSoon
        variant="card"
        title="بستن حساب‌ها"
        expectedSprint="۲۴"
        icon="lock-2"
        description="بستن دورهٔ مالی یعنی سند اختتامیهٔ خودکار برای حساب‌های موقت و سند افتتاحیهٔ خودکار برای دورهٔ بعد — برگشت‌پذیر و ثبت‌شده به‌صورت تاریخچه، نه یک فلگ ساده روی وضعیت دوره."
        bullets={[
          'بستن حساب‌های موقت (درآمد/هزینه) با یک کلیک',
          'سند اختتامیه و افتتاحیهٔ خودکار دورهٔ بعد',
          'بازگشایی برگشت‌پذیر دوره — یک تاریخچه، نه یک فلگ',
        ]}
      />
    </PageShell>
  )
}
