// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۲) — دفتر روزنامه/کل/معین/تفصیلی.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon } from '@atlas/ui'
import { LedgersTabs } from './components/ledgers-tabs'

export const metadata = { title: 'دفاتر قانونی | بازار' }

export default async function LedgersPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  return (
    <PageShell
      title="دفاتر (روزنامه/کل/معین)"
      description="چهار دفتر قانونی، هر کدام یک گزارش جدا"
      comingSoon
      expectedSprint="۲۴"
    >
      <ComingSoon
        variant="overlay"
        title="دفاتر قانونی"
        expectedSprint="۲۴"
        icon="book-open"
        description="دفتر روزنامه، دفتر کل، دفتر معین و دفتر تفصیلی — چهار گزارش جدا از همان سندهای ثبت‌شده، نه یک گزارش ترکیبی."
        bullets={[
          'دفتر روزنامه: تمام ردیف‌های سند به ترتیب تاریخ',
          'دفتر کل و معین: تجمیع بر مبنای سطح کدینگ',
          'دفتر تفصیلی: مانده به تفکیک هر مشتری/تأمین‌کننده',
          'خروجی چاپی مطابق فرم استاندارد ممیزی',
        ]}
      >
        <LedgersTabs />
      </ComingSoon>
    </PageShell>
  )
}
