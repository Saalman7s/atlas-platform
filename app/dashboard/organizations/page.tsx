import { db } from '@/lib/db'
import { requireRole } from '@/lib/current-user'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Building2, Users, Store, UserCheck } from 'lucide-react'

export const metadata = { title: 'مدیریت سازمان‌ها | اعتبار' }

const typeLabel: Record<string, string> = {
  GOVERNMENT: 'دولتی', PRIVATE: 'خصوصی', SEMI_GOVERNMENT: 'نیمه‌دولتی',
}
const typeBg: Record<string, string> = {
  GOVERNMENT: 'bg-info/10 text-info', PRIVATE: 'bg-primary/10 text-primary', SEMI_GOVERNMENT: 'bg-warning/10 text-warning',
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
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت سازمان‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">{orgs.length} سازمان ثبت‌شده در سیستم</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/organizations/new">
              <Button size="sm">
                <KeenIcon icon="plus" className="me-1.5" />
                سازمان جدید
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        {orgs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="size-16 rounded-full bg-accent flex items-center justify-center mb-4">
              <Building2 className="size-7 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold mb-1">هیچ سازمانی ثبت نشده</h3>
            <p className="text-sm text-muted-foreground mb-5 max-w-xs">اولین سازمان را اضافه کنید تا مدیریت چندمستاجری را شروع کنید</p>
            <Link href="/dashboard/organizations/new">
              <Button size="sm">افزودن سازمان</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {orgs.map((org) => (
              <Card key={org.id} className="flex flex-col">
                <CardContent className="pt-6 pb-4 px-5 flex flex-col gap-4 grow">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={`size-12 rounded-lg flex items-center justify-center shrink-0 ${typeBg[org.type] ?? 'bg-muted text-muted-foreground'}`}>
                        <Building2 className="size-6" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">{org.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">{org.code}</div>
                      </div>
                    </div>
                    <Badge variant={org.isActive ? 'success' : 'secondary'} className="shrink-0">
                      {org.isActive ? 'فعال' : 'غیرفعال'}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">{typeLabel[org.type] ?? org.type}</div>
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-dashed border-border">
                    <div className="flex flex-col items-center gap-1">
                      <UserCheck className="size-4 text-primary" />
                      <div className="text-base font-bold text-primary">{org.personnelCount.toLocaleString('fa-IR')}</div>
                      <div className="text-xs text-muted-foreground">پرسنل</div>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <Store className="size-4 text-success" />
                      <div className="text-base font-bold text-success">{org.supplierCount.toLocaleString('fa-IR')}</div>
                      <div className="text-xs text-muted-foreground">تأمین‌کننده</div>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <Users className="size-4 text-info" />
                      <div className="text-base font-bold text-info">{org.userCount.toLocaleString('fa-IR')}</div>
                      <div className="text-xs text-muted-foreground">کاربر</div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="px-5 py-3 border-t border-border gap-2">
                  <Link href={`/dashboard/organizations/${org.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      <KeenIcon icon="eye" className="me-1.5" />مشاهده
                    </Button>
                  </Link>
                  <Link href={`/dashboard/organizations/${org.id}/edit`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full">
                      <KeenIcon icon="pencil" className="me-1.5" />ویرایش
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </Container>
    </>
  )
}
