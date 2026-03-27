import { db } from '@/lib/db'
import { requireAuth } from '@/lib/current-user'
import { redirect } from 'next/navigation'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Badge } from '@/components/ui/badge'
import { KeenIcon } from '@/components/ui/keenicons'

const statusLabel: Record<string, string> = {
  PENDING: 'در انتظار', APPROVED: 'تایید شده', REJECTED: 'رد شده', CANCELLED: 'لغو شده',
}
const statusVariant: Record<string, 'warning' | 'success' | 'destructive' | 'secondary'> = {
  PENDING: 'warning', APPROVED: 'success', REJECTED: 'destructive', CANCELLED: 'secondary',
}

function fmt(n: number | string) {
  return new Intl.NumberFormat('fa-IR').format(Number(n))
}

async function getData(orgId: string) {
  const [items, agg] = await Promise.all([
    db.creditRequest.findMany({
      where: { organizationId: orgId },
      include: { personnel: { select: { firstName: true, lastName: true } }, supplier: { select: { name: true } } },
      orderBy: { createdAt: 'desc' }, take: 50,
    }),
    db.creditRequest.groupBy({ by: ['status'], where: { organizationId: orgId }, _count: { id: true } }),
  ])
  return { items, agg }
}

export default async function CreditsReportPage() {
  const user = await requireAuth().catch(() => null)
  if (!user) redirect('/login')
  const orgId = user.organizationId
  if (!orgId) redirect('/login')

  const { items, agg } = await getData(orgId)
  const counts = Object.fromEntries(agg.map((a) => [a.status, a._count.id]))

  const kpis = [
    { label: 'کل درخواست‌ها', value: items.length, icon: 'document', color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'در انتظار بررسی', value: counts['PENDING'] ?? 0, icon: 'time', color: 'text-warning', bg: 'bg-warning/10' },
    { label: 'تایید شده', value: counts['APPROVED'] ?? 0, icon: 'check-circle', color: 'text-success', bg: 'bg-success/10' },
    { label: 'رد شده', value: counts['REJECTED'] ?? 0, icon: 'cross-circle', color: 'text-danger', bg: 'bg-danger/10' },
  ]

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>گزارش درخواست‌های اعتبار</ToolbarTitle>
          <p className="text-sm text-muted-foreground">تحلیل و بررسی درخواست‌های اعتبار ثبت‌شده</p>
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
        <div className="p-5 border-b border-border font-semibold">لیست درخواست‌ها</div>
        <div className="divide-y divide-border">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-4 gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                  {item.personnel.firstName?.[0]}{item.personnel.lastName?.[0]}
                </div>
                <div className="min-w-0"><div className="font-medium text-sm">{item.personnel.firstName} {item.personnel.lastName}</div><div className="text-xs text-muted-foreground">{item.supplier.name}</div></div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium">{fmt(item.monthlyLimit.toString())} ریال</span>
                <Badge variant={statusVariant[item.status] ?? 'secondary'}>{statusLabel[item.status] ?? item.status}</Badge>
              </div>
            </div>
          ))}
          {items.length === 0 && <div className="p-8 text-center text-muted-foreground text-sm">هیچ درخواستی ثبت نشده است</div>}
        </div>
      </div>
    </Container>
  )
}
