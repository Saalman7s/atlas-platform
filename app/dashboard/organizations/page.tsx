import { db } from '@/lib/db'
import { requireRole } from '@/lib/current-user'
import { redirect } from 'next/navigation'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import Link from 'next/link'

export const metadata = { title: 'مدیریت سازمان\u200cها | اعتبار' }

const typeLabel: Record<string, string> = {
  GOVERNMENT: 'دولتی', PRIVATE: 'خصوصی', SEMI_GOVERNMENT: 'نیمه\u200cدولتی',
}

async function getData() {
  const [orgs, userCounts, supplierCounts, personnelCounts] = await Promise.all([
    db.organization.findMany({ orderBy: { createdAt: 'desc' } }),
    db.user.groupBy({ by: ['organizationId'], _count: { id: true } }),
    db.supplier.groupBy({ by: ['organizationId'], _count: { id: true } }),
    db.personnel.groupBy({ by: ['organizationId'], _count: { id: true }, where: { deletedAt: null } }),
  ])
  const userMap = Object.fromEntries(userCounts.map((u) => [u.organizationId ?? '', u._count.id]))
  const supMap = Object.fromEntries(supplierCounts.map((s) => [s.organizationId ?? '', s._count.id]))
  const perMap = Object.fromEntries(personnelCounts.map((p) => [p.organizationId ?? '', p._count.id]))
  return orgs.map((o) => ({ ...o, userCount: userMap[o.id] ?? 0, supplierCount: supMap[o.id] ?? 0, personnelCount: perMap[o.id] ?? 0 }))
}

export default async function OrganizationsPage() {
  const user = await requireRole(['SUPER_ADMIN']).catch(() => null)
  if (!user) redirect('/dashboard')

  const orgs = await getData()

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>مدیریت سازمان\u200cها</ToolbarTitle>
          <p className="text-sm text-muted-foreground">{orgs.length} سازمان ثبت\u200cشده در سیستم</p>
        </ToolbarHeading>
        <ToolbarActions>
          <Link href="/dashboard/organizations/new">
            <Button variant="primary" size="sm"><KeenIcon icon="plus" className="me-1.5" />سازمان جدید</Button>
          </Link>
        </ToolbarActions>
      </Toolbar>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {orgs.map((org) => (
          <div key={org.id} className="card p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <KeenIcon icon="building" className="text-primary text-xl" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">{org.name}</div>
                  <div className="text-xs text-muted-foreground">{org.code}</div>
                </div>
              </div>
              <Badge variant={org.isActive ? 'success' : 'secondary'}>{org.isActive ? 'فعال' : 'غیرفعال'}</Badge>
            </div>
            <div className="text-xs text-muted-foreground">{typeLabel[org.type] ?? org.type}</div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
              <div className="text-center">
                <div className="text-base font-bold text-primary">{org.personnelCount}</div>
                <div className="text-xs text-muted-foreground">پرسنل</div>
              </div>
              <div className="text-center">
                <div className="text-base font-bold text-success">{org.supplierCount}</div>
                <div className="text-xs text-muted-foreground">تامین\u200cکننده</div>
              </div>
              <div className="text-center">
                <div className="text-base font-bold text-info">{org.userCount}</div>
                <div className="text-xs text-muted-foreground">کاربر</div>
              </div>
            </div>
            <div className="flex gap-2 mt-auto">
              <Link href={"/dashboard/organizations/" + org.id} className="flex-1">
                <Button variant="outline" size="sm" className="w-full"><KeenIcon icon="eye" className="me-1.5" />مشاهده</Button>
              </Link>
              <Link href={"/dashboard/organizations/" + org.id + "/edit"} className="flex-1">
                <Button variant="outline" size="sm" className="w-full"><KeenIcon icon="pencil" className="me-1.5" />ویرایش</Button>
              </Link>
            </div>
          </div>
        ))}
        {orgs.length === 0 && (
          <div className="col-span-full card p-10 text-center text-muted-foreground">
            <KeenIcon icon="building" className="text-4xl mx-auto mb-3 opacity-30" />
            <p>هیچ سازمانی ثبت نشده است</p>
          </div>
        )}
      </div>
    </Container>
  )
}
