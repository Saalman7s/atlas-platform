// فاز ۲۴ گام ۳ / کارت ۳۲ — دفاتر قانونی (ت۴۶، ت۴۸، ت۵۱).
// Source: apps/bazaar/app/(protected)/accounting/trial-balance/page.tsx (الگوی guard + mount)
//
// ت۴۶: صفحه فقط guard + mount است — هیچ منطق گزارش، کوئری، یا ستون اینجا نیست.
// سه تب کلید تعریف را عوض می‌کنند، نه سه جدول مجزا (ت۴۸).
//
// ت۵۱: توضیح صفحه فقط «ستونی» را وعده می‌دهد — نه فرم استاندارد ممیزی (گام آینده)،
// نه تفصیلی شناور (گام ۵).
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell } from '@atlas/ui'
import { ReportView } from '@/components/reports/report-view'
import { LedgersTabBar } from './components/ledgers-tab-bar'

export const metadata = { title: 'دفاتر | بازار' }

const TAB_KEYS = {
  journal: 'JOURNAL_BOOK',
  ledger: 'GENERAL_LEDGER',
  moin: 'SUBSIDIARY_LEDGER',
} as const

type TabValue = keyof typeof TAB_KEYS

export default async function LedgersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  const params = await searchParams
  const tab = (params.tab ?? 'journal') as TabValue
  const definitionKey = TAB_KEYS[tab] ?? TAB_KEYS.journal

  return (
    <PageShell
      title="دفاتر (روزنامه/کل/معین)"
      description="دفاتر قانونی ستونی — گردش و مانده حساب‌ها به ترتیب تاریخ."
    >
      <LedgersTabBar activeTab={tab} />
      <ReportView definitionKey={definitionKey} />
    </PageShell>
  )
}
