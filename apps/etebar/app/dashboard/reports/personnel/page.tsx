import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { KeenIcon } from '@/components/ui/keenicons'

export const metadata = { title: 'گزارش پرسنل | اعتبار' }

function formatNum(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n)
}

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

export default async function PersonnelReportPage() {
  const user = await requireRole(['SUPER_ADMIN', 'ADMIN', 'OPERATOR']).catch(() => null)
  if (!user) redirect('/dashboard')

  const orgId = user.organizationId
  const orgWhere = orgId ? { organizationId: orgId } : {}

  const [total, active, creditCount, supplierCount] = await Promise.all([
    db.personnel.count({ where: { deletedAt: null, ...orgWhere } }),
    db.personnel.count({ where: { deletedAt: null, status: 'ACTIVE', ...orgWhere } }),
    db.creditRequest.count({ where: { status: 'APPROVED', ...orgWhere } }),
    db.supplier.count({ where: { isActive: true, ...orgWhere } }),
  ])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>گزارش پرسنل</ToolbarTitle>
            <p className="text-sm text-muted-foreground">خلاصه وضعیت پرسنل و اعتبارها</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          <StatCard
            icon="people"
            label="کل پرسنل"
            value={formatNum(total)}
            sub="نفر ثبت‌شده"
            color="primary"
          />
          <StatCard
            icon="user-tick"
            label="پرسنل فعال"
            value={formatNum(active)}
            sub={`از ${formatNum(total)} نفر`}
            color="success"
          />
          <StatCard
            icon="credit-cart"
            label="اعتبار تأیید‌شده"
            value={formatNum(creditCount)}
            sub="اعتبار پرداخت‌شده"
            color="warning"
          />
          <StatCard
            icon="shop"
            label="فروشگاه فعال"
            value={formatNum(supplierCount)}
            sub="تأمین‌کننده طرف قرارداد"
            color="destructive"
          />
        </div>

        {/* ── Placeholder ── */}
        <Card className="mt-5 p-6 flex flex-col items-center justify-center text-center min-h-48 gap-3">
          <div className="flex size-14 items-center justify-center rounded-full bg-accent">
            <KeenIcon icon="people" className="text-xl text-muted-foreground" />
          </div>
          <div>
            <p className="text-base font-semibold">جدول تفصیلی پرسنل</p>
            <p className="text-sm text-muted-foreground mt-1">جدول آمار پرسنل به زودی اضافه می‌شود</p>
          </div>
          <Badge variant="outline">به زودی</Badge>
        </Card>
      </Container>
    </>
  )
}
