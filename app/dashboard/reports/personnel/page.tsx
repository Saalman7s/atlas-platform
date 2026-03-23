import { redirect } from 'next/navigation'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export const metadata = { title: 'گزارش پرسنل | اعتبار' }

export default async function PersonnelReportPage() {
  const user = await requireRole(['SUPER_ADMIN', 'ADMIN', 'OPERATOR']).catch(() => null)
  if (!user) redirect('/dashboard')

  const orgId = user.organizationId

  const [totalPersonnel, activePersonnel, creditCount, supplierCount] = await Promise.all([
    db.personnel.count({ where: { deletedAt: null, ...(orgId ? { organizationId: orgId } : {}) } }),
    db.personnel.count({ where: { deletedAt: null, status: 'ACTIVE', ...(orgId ? { organizationId: orgId } : {}) } }),
    db.creditRequest.count({ where: { status: 'APPROVED', ...(orgId ? { organizationId: orgId } : {}) } }),
    db.supplier.count({ where: { isActive: true, ...(orgId ? { organizationId: orgId } : {}) } }),
  ])

  const stats = [
    { label: 'کل پرسنل', value: totalPersonnel.toLocaleString('fa-IR'), color: 'text-blue-600' },
    { label: 'پرسنل فعال', value: activePersonnel.toLocaleString('fa-IR'), color: 'text-green-600' },
    { label: 'اعتبارهای تأییدشده', value: creditCount.toLocaleString('fa-IR'), color: 'text-purple-600' },
    { label: 'فروشگاه‌های فعال', value: supplierCount.toLocaleString('fa-IR'), color: 'text-orange-600' },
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
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-6">
          {stats.map((s, i) => (
            <Card key={i} className="p-5">
              <div className="text-sm text-muted-foreground mb-1">{s.label}</div>
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
            </Card>
          ))}
        </div>
        <Card className="p-6 flex items-center justify-center text-muted-foreground text-sm min-h-48">
          <Badge variant="outline">جدول تفصیلی پرسنل به زودی...</Badge>
        </Card>
      </Container>
    </>
  )
}
