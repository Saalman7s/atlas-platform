import { db } from '@/lib/db'
import { requireRole } from '@/lib/current-user'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import { redirect } from 'next/navigation'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

const statusLabel: Record<string, string> = {
  DRAFT: 'پیش‌نویس', ACTIVE: 'فعال', EXPIRED: 'منقضی', TERMINATED: 'فسخ شده',
}
const statusVariant: Record<string, 'secondary' | 'success' | 'warning' | 'destructive'> = {
  DRAFT: 'secondary', ACTIVE: 'success', EXPIRED: 'warning', TERMINATED: 'destructive',
}

function fmt(n: number | string | null) {
  if (!n) return '—'
  return new Intl.NumberFormat('fa-IR').format(Number(n))
}

async function getData(orgId: string) {
  const [items, agg] = await Promise.all([
    db.contract.findMany({
      where: { organizationId: orgId },
      include: { supplier: { select: { name: true } } },
      orderBy: { createdAt: 'desc' }, take: 50,
    }),
    db.contract.groupBy({ by: ['status'], where: { organizationId: orgId }, _count: { id: true } }),
  ])
  return { items, agg }
}

export default async function ContractsReportPage() {
  const user = await requireRole(FINANCE_ADMIN_ROLES).catch(() => null)
  if (!user) redirect('/dashboard')
  const orgId = user.organizationId
  if (!orgId) redirect('/dashboard')

  const { items, agg } = await getData(orgId)
  const counts = Object.fromEntries(agg.map((a) => [a.status, a._count.id]))

  const kpis = [
    { label: 'کل قراردادها', value: items.length, icon: 'document', color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'فعال', value: counts['ACTIVE'] ?? 0, icon: 'check-circle', color: 'text-success', bg: 'bg-success/10' },
    { label: 'منقضی', value: counts['EXPIRED'] ?? 0, icon: 'time', color: 'text-warning', bg: 'bg-warning/10' },
    { label: 'پیش‌نویس', value: counts['DRAFT'] ?? 0, icon: 'notepad-edit', color: 'text-secondary-foreground', bg: 'bg-muted' },
  ]

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>گزارش قراردادها</ToolbarTitle>
          <p className="text-sm text-muted-foreground">بررسی و تحلیل قراردادهای سازمان با تامین‌کنندگان</p>
        </ToolbarHeading>
      </Toolbar>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpis.map((k) => (
          <div key={k.label} className="card p-5 flex gap-3 items-center">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${k.bg}`}>
              <KeenIcon icon={k.icon} className={`text-lg ${k.color}`} />
            </div>
            <div><div className="text-xs text-muted-foreground">{k.label}</div><div className={`text-xl font-bold ${k.color}`}>{k.value}</div></div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="p-5 border-b border-border font-semibold">لیست قراردادها</div>
        <div className="divide-y divide-border">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-4 gap-3 flex-wrap">
              <div className="min-w-0">
                <div className="font-medium text-sm">{item.title}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{item.supplier.name} · شماره {item.contractNumber}</div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="text-sm text-muted-foreground hidden sm:block">{fmt(item.fixedFee?.toString() ?? null)} ریال</span>
                <Badge variant={statusVariant[item.status] ?? 'secondary'}>{statusLabel[item.status] ?? item.status}</Badge>
              </div>
            </div>
          ))}
          {items.length === 0 && <div className="p-8 text-center text-muted-foreground text-sm">هیچ قراردادی ثبت نشده است</div>}
        </div>
      </div>
    </Container>
  )
}
