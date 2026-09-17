// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۲-۹) — صورت‌های مالی.
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { PageShell, ComingSoon, SampleDataNotice, Card, CardHeader, CardHeading, CardContent } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { formatToman } from '@/app/(protected)/products/lib/format'
import { sampleBalanceSheet, sampleIncomeStatement, type FinancialLineItem } from '@/lib/sample-data'

export const metadata = { title: 'صورت‌های مالی | بازار' }

function LineItems({ items, bold }: { items: FinancialLineItem[]; bold?: boolean }) {
  return (
    <ul className="divide-y divide-border">
      {items.map((item) => (
        <li key={item.title} className="flex items-center justify-between py-2 text-sm">
          <span className={bold ? 'font-medium text-foreground' : 'text-muted-foreground'}>{item.title}</span>
          <span className="font-mono">{formatToman(item.amount)}</span>
        </li>
      ))}
    </ul>
  )
}

export default async function FinancialStatementsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || (role !== 'ADMIN' && role !== 'SUPER_ADMIN')) redirect('/pos')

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
                <LineItems items={sampleBalanceSheet.assets} />
                <div className="flex items-center justify-between pt-2 text-sm font-semibold">
                  <span>جمع دارایی‌ها</span>
                  <span className="font-mono">{formatToman(totalAssets)}</span>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardHeading>ترازنامه — بدهی و حقوق مالکانه</CardHeading></CardHeader>
              <CardContent>
                <LineItems items={sampleBalanceSheet.liabilities} />
                <LineItems items={sampleBalanceSheet.equity} bold />
                <div className="flex items-center justify-between pt-2 text-sm font-semibold">
                  <span>جمع بدهی و حقوق مالکانه</span>
                  <span className="font-mono">{formatToman(totalLiabilities + totalEquity)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader><CardHeading>صورت سود و زیان</CardHeading></CardHeader>
            <CardContent>
              <LineItems items={sampleIncomeStatement.revenue} bold />
              <LineItems items={sampleIncomeStatement.costOfGoodsSold} />
              <LineItems items={sampleIncomeStatement.operatingExpenses} />
              <div className="flex items-center justify-between pt-2 text-sm font-semibold">
                <span>سود خالص دوره</span>
                <span className="font-mono">{formatToman(netProfit)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </ComingSoon>
    </PageShell>
  )
}
