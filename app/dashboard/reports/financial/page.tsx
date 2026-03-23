import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'

export const metadata = { title: 'گزارش مالی | اعتبار' }

export default async function FinancialReportPage() {
  const user = await requireRole(['SUPER_ADMIN', 'ADMIN']).catch(() => null)
  if (!user) redirect('/dashboard')

  const orgId = user.organizationId

  const [creditCount, expenseTotal, contractCount, installmentCount] = await Promise.all([
    db.creditRequest.count({ where: { status: 'APPROVED', ...(orgId ? { organizationId: orgId } : {}) } }),
    db.expense.aggregate({ _sum: { amount: true }, where: orgId ? { organizationId: orgId } : {} }),
    db.contract.count({ where: { ...(orgId ? { organizationId: orgId } : {}) } }),
    db.installment.count({ where: orgId ? { organizationId: orgId } : {} }),
  ])

  const stats = [
    { label: 'اعتبارهای تأییدشده', value: creditCount.toLocaleString('fa-IR'), color: 'text-blue-600' },
    { label: 'کل هزینه‌ها', value: formatCurrency(Number(expenseTotal._sum.amount ?? 0)), color: 'text-red-600' },
    { label: 'قراردادهای فعال', value: contractCount.toLocaleString('fa-IR'), color: 'text-green-600' },
    { label: 'کل اقساط', value: installmentCount.toLocaleString('fa-IR'), color: 'text-orange-600' },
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
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
          {stats.map((s, i) => (
            <Card key={i} className="p-5">
              <div className="text-sm text-muted-foreground mb-1">{s.label}</div>
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            </Card>
          ))}
        </div>
        <Card className="p-6 flex items-center justify-center text-muted-foreground text-sm min-h-48">
          <Badge variant="outline">نمودار تفصیلی به زودی...</Badge>
        </Card>
      </Container>
    </>
  )
}
