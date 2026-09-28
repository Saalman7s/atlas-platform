// فاز ۲۴ گام ۳ / کارت ۳۰ — تراز آزمایشی واقعی (ت۴۶، ت۳۷، ت۳۸، ت۳۹).
// «به‌زودی» و دادهٔ نمونه حذف شدند؛ صفحه فقط یک guard + mount است.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell } from '@atlas/ui'
import { ReportView } from '@/components/reports/report-view'

export const metadata = { title: 'تراز آزمایشی | بازار' }

export default async function TrialBalancePage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell
      title="تراز آزمایشی"
      description="تراز ۲/۴/۶ ستونی در سطح کل، معین و تفصیلی"
    >
      {/* ت۳۸ — ستون مانده ابتدای دوره در تراز ۶ ستونی خالص همهٔ سطرهای ثبت‌شده پیش از
          تاریخ شروع بازه است؛ سند افتتاحیهٔ رسمی هنوز در سیستم وجود ندارد و در گام ۸
          اضافه خواهد شد. */}
      <p className="text-sm text-muted-foreground pe-1">
        مانده ابتدای دوره در تراز ۶ ستونی برابر خالص تمام اسناد ثبت‌شده پیش از بازهٔ
        انتخابی است؛ سند افتتاحیهٔ رسمی هنوز در سیستم موجود نیست و در گام ۸ اضافه
        می‌شود.
      </p>
      <ReportView definitionKey="TRIAL_BALANCE" />
    </PageShell>
  )
}
