import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'
import { CreditCard, FileText, ReceiptText, TrendingUp } from 'lucide-react'

export const metadata = { title: 'گزارش مالی | اعتبار' }

export default async function FinancialReportPage() {
  const user = await requireRole(['SUPER_ADMIN', 'ADMIN']).catch(() => null)
  if (!user) redirect('/dashboard')

  const orgId = user.organizationId
  const orgWhere = orgId ? { organizationId: orgId } : {}

  const [creditCount, expenseTotal, contractCount, installmentCount, paidInstallments] = await Promise.all([
    db.creditRequest.count({ where: { ...orgWhere, status: 'APPROVED' } }),
    db.expense.aggregate({ _sum: { amount: true }, where: orgWhere }),
    db.contract.count({ where: { ...orgWhere, status: 'ACTIVE' } }),
    db.installment.count({ where: orgWhere }),
    db.installment.aggregate({ _sum: { paidAmount: true }, where: { ...orgWhere, status: { in: ['PAID', 'PARTIAL'] } } }),
  ])

  const kpis = [
    { label: 'اعتبارهای تأییدشده', value: creditCount.toLocaleString('fa-IR'), sub: 'درخواست تأیید شده', icon: CreditCard, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'کل هزینه‌ها', value: formatCurrency(Number(expenseTotal._sum.amount ?? 0)), sub: 'مجموع هزینه‌های ثبت‌شده', icon: TrendingUp, color: 'text-danger', bg: 'bg-danger/10' },
    { label: 'قراردادهای فعال', value: contractCount.toLocaleString('fa-IR'), sub: 'قرارداد در حال اجرا', icon: FileText, color: 'text-success', bg: 'bg-success/10' },
    { label: 'مجموع اقساط دریافتی', value: formatCurrency(Number(paidInstallments._sum.paidAmount ?? 0)), sub: `از ${installmentCount.toLocaleString('fa-IR')} قسط`, icon: ReceiptText, color: 'text-warning', bg: 'bg-warning/10' },
  ]

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>گزارش مالی</ToolbarTitle>
            <p className="text-sm text-muted-foreground">خلاصه وضعیت مالی سازمان</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-7">
          {kpis.map((k, i) => (
            <Card key={i} className="p-5">
              <CardContent className="p-0 flex items-start gap-4">
                <div className={`size-11 rounded-lg flex items-center justify-center shrink-0 ${k.bg}`}>
                  <k.icon className={`size-5 ${k.color}`} />
                </div>
                <div className="min-w-0">
                  <div className={`text-2xl font-bold ${k.color}`}>{k.value}</div>
                  <div className="text-sm font-medium text-foreground mt-0.5">{k.label}</div>
                  <div className="text-xs text-muted-foreground">{k.sub}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card className="p-6 flex flex-col items-center justify-center text-center min-h-48 gap-3">
          <div className="size-14 rounded-full bg-accent flex items-center justify-center">
            <TrendingUp className="size-6 text-muted-foreground" />
          </div>
          <div>
            <p className="text-base font-semibold">نمودار تفصیلی</p>
            <p className="text-sm text-muted-foreground mt-1">نمودارهای تحلیلی به زودی اضافه می‌شوند</p>
          </div>
          <Badge variant="outline">به زودی</Badge>
        </Card>
      </Container>
    </>
  )
}
