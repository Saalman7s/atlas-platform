// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۹) — صورت‌های مالی.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon, SampleDataNotice, Card, CardHeader, CardHeading, CardContent } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { db } from '@/lib/db'
import { DEFAULT_STORE_SETTINGS } from '@/lib/store-settings'
import { formatMoney, resolveMoneyDisplay, type MoneyDisplay } from '@/lib/money/display'
import { sampleBalanceSheet, sampleIncomeStatement, type FinancialLineItem } from '@/lib/sample-data'

export const metadata = { title: 'صورت‌های مالی | بازار' }

// کارت ۰۹ ریال: این صفحه 'use client' ندارد (PACK §۴، یکی از سه صدازنندهٔ
// غیرکلاینت در کل برنامه)، پس شکل صریح `formatMoney(x, display)` را می‌گیرد و
// `display` را به‌عنوان prop پایین می‌دهد — نه hook.
function LineItems({ items, bold, display }: { items: FinancialLineItem[]; bold?: boolean; display: MoneyDisplay }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <li key={item.title} className="flex items-center justify-between py-2 text-sm">
          <span className={bold ? 'font-medium text-foreground' : 'text-muted-foreground'}>{item.title}</span>
          <span className="font-mono">{formatMoney(item.amount, display)}</span>
        </li>
      ))}
    </ul>
  )
}

export default async function FinancialStatementsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

  // 🔴 سطح `'SCREEN'` است، نه `'PRINT'`: OQ-5 = الف فهرست چاپ را روی فیش فروش و
  // برگهٔ لیبل بست (هر دو کارت ۰۵). این صورت مالی چاپ می‌شود ولی در آن فهرست نیست.
  // فقط دو ستون تنظیم خوانده می‌شود (نه کل StoreSettings) — همان دو چیزی که
  // resolveMoneyDisplay لازم دارد؛ سازمان ناشناخته به پیش‌فرض سرور می‌افتد (ریال).
  const organizationId = (session.user as { organizationId?: string } | undefined)?.organizationId
  const org = organizationId
    ? await db.organization.findUnique({
        where: { id: organizationId },
        select: { displayTomanInsteadOfRial: true, tomanDisplayScope: true },
      })
    : null
  const display = resolveMoneyDisplay(org ?? DEFAULT_STORE_SETTINGS, 'SCREEN')

  const totalAssets = sampleBalanceSheet.assets.reduce((s, i) => s + i.amount, 0)
  const totalLiabilities = sampleBalanceSheet.liabilities.reduce((s, i) => s + i.amount, 0)
  const totalEquity = sampleBalanceSheet.equity.reduce((s, i) => s + i.amount, 0)

  const totalRevenue = sampleIncomeStatement.revenue.reduce((s, i) => s + i.amount, 0)
  const totalCogs = sampleIncomeStatement.costOfGoodsSold.reduce((s, i) => s + i.amount, 0)
  const totalOpex = sampleIncomeStatement.operatingExpenses.reduce((s, i) => s + i.amount, 0)
  const netProfit = totalRevenue - totalCogs - totalOpex

  return (
    <PageShell title="صورت‌های مالی" description="ترازنامه و صورت سود و زیان طبق استانداردهای حسابداری ایران" comingSoon expectedSprint="۲۴">
      <ComingSoon
        variant="overlay"
        title="صورت‌های مالی"
        expectedSprint="۲۴"
        icon="graph-up"
        description="صورت وضعیت مالی، صورت سود و زیان، صورت سود و زیان جامع، صورت جریان‌های نقدی و یادداشت‌های توضیحی — طبق صورت‌های مالی نمونهٔ سازمان حسابرسی."
        bullets={[
          'صورت وضعیت مالی (ترازنامه) و صورت سود و زیان',
          'صورت جریان‌های نقدی: عملیاتی، سرمایه‌گذاری، تأمین مالی',
          'یادداشت‌های توضیحی پیوست هر صورت مالی',
        ]}
      >
        <div className="space-y-3">
          <SampleDataNotice expectedSprint="۲۴" />
          <p className="text-xs text-muted-foreground">تا تاریخ {toJalali(sampleBalanceSheet.asOf)}</p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardHeading>ترازنامه — دارایی‌ها</CardHeading></CardHeader>
              <CardContent>
                <LineItems items={sampleBalanceSheet.assets} display={display} />
                <div className="flex items-center justify-between pt-2 text-sm font-semibold">
                  <span>جمع دارایی‌ها</span>
                  <span className="font-mono">{formatMoney(totalAssets, display)}</span>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardHeading>ترازنامه — بدهی و حقوق مالکانه</CardHeading></CardHeader>
              <CardContent>
                <LineItems items={sampleBalanceSheet.liabilities} display={display} />
                <LineItems items={sampleBalanceSheet.equity} bold display={display} />
                <div className="flex items-center justify-between pt-2 text-sm font-semibold">
                  <span>جمع بدهی و حقوق مالکانه</span>
                  <span className="font-mono">{formatMoney(totalLiabilities + totalEquity, display)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader><CardHeading>صورت سود و زیان</CardHeading></CardHeader>
            <CardContent>
              <LineItems items={sampleIncomeStatement.revenue} bold display={display} />
              <LineItems items={sampleIncomeStatement.costOfGoodsSold} display={display} />
              <LineItems items={sampleIncomeStatement.operatingExpenses} display={display} />
              <div className="flex items-center justify-between pt-2 text-sm font-semibold">
                <span>سود خالص دوره</span>
                <span className="font-mono">{formatMoney(netProfit, display)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </ComingSoon>
    </PageShell>
  )
}
