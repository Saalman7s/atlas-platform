import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, UserCheck, CreditCard, Store } from 'lucide-react'

export const metadata = { title: 'گزارش پرسنل | اعتبار' }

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

  const kpis = [
    { label: 'کل پرسنل', value: total.toLocaleString('fa-IR'), sub: 'نفر ثبت‌شده', icon: Users, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'پرسنل فعال', value: active.toLocaleString('fa-IR'), sub: `از ${total.toLocaleString('fa-IR')} نفر`, icon: UserCheck, color: 'text-success', bg: 'bg-success/10' },
    { label: 'اعتبار تأیید‌شده', value: creditCount.toLocaleString('fa-IR'), sub: 'اعتبار پرداخت‌شده', icon: CreditCard, color: 'text-info', bg: 'bg-info/10' },
    { label: 'فروشگاه فعال', value: supplierCount.toLocaleString('fa-IR'), sub: 'تأمین‌کننده طرف قرارداد', icon: Store, color: 'text-warning', bg: 'bg-warning/10' },
  ]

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
            <Users className="size-6 text-muted-foreground" />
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
