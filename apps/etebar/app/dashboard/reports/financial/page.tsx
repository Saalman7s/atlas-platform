import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { KeenIcon } from '@/components/ui/keenicons'

function formatNum(n: number) {
  return new Intl.NumberFormat('fa-IR').format(Math.round(n))
}

export const metadata = { title: 'گزارش مالی | اعتبار' }

/* ───────── StatCard ───────── */

interface StatCardProps {
  icon: string
  label: string
  value: string
  sub?: string
  color: 'primary' | 'success' | 'warning' | 'destructive'
}

function StatCard({ icon, label, value, sub, color }: StatCardProps) {
  const colorMap: Record<StatCardProps['color'], string> = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    destructive: 'bg-destructive/10 text-destructive',
  }

  return (
    <Card className="p-5 flex items-start gap-4">
      <div className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${colorMap[color]}`}>
        <KeenIcon icon={icon} className="text-xl" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-sm text-muted-foreground">{label}</p>
        <p className="text-2xl font-bold text-mono">{value}</p>
        {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
      </div>
    </Card>
  )
}

/* ───────── Page ───────── */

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
    db.installment.aggregate({
      _sum: { paidAmount: true },
      where: { ...orgWhere, status: { in: ['PAID', 'PARTIAL'] } },
    }),
  ])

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
        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          <StatCard
            icon="credit-cart"
            label="اعتبارهای تأییدشده"
            value={formatNum(creditCount)}
            sub="درخواست تأیید شده"
            color="primary"
          />
          <StatCard
            icon="arrow-down"
            label="کل هزینه‌ها"
            value={`${formatNum(Number(expenseTotal._sum.amount ?? 0))} ریال`}
            sub="مجموع هزینه‌های ثبت‌شده"
            color="destructive"
          />
          <StatCard
            icon="document"
            label="قراردادهای فعال"
            value={formatNum(contractCount)}
            sub="قرارداد در حال اجرا"
            color="success"
          />
          <StatCard
            icon="receipt-square"
            label="مجموع اقساط دریافتی"
            value={`${formatNum(Number(paidInstallments._sum.paidAmount ?? 0))} ریال`}
            sub={`از ${formatNum(installmentCount)} قسط`}
            color="warning"
          />
        </div>

        {/* ── Placeholder Chart ── */}
        <Card className="mt-5 p-6 flex flex-col items-center justify-center text-center min-h-48 gap-3">
          <div className="flex size-14 items-center justify-center rounded-full bg-accent">
            <KeenIcon icon="chart-line" className="text-xl text-muted-foreground" />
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
