import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Users, UserCheck, CreditCard, Award } from 'lucide-react'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { Card, CardContent } from '@/components/ui/card'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { PersonnelFilters } from './_components/personnel-filters'
import { PersonnelCards } from './_components/personnel-cards'

export const metadata = { title: 'لیست پرسنل | سامانه مدیریت اعتبارات' }

function formatNum(n: number) {
  return new Intl.NumberFormat('fa-IR').format(n)
}

/* ───────── StatCard ───────── */

interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  sub?: string
  color: string
}

function StatCard({ icon: Icon, label, value, sub, color }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div className={`size-10 rounded-xl flex items-center justify-center ${color}`}>
            <Icon className="size-5" />
          </div>
        </div>
        <div className="mt-auto">
          <p className="text-sm text-muted-foreground mb-1">{label}</p>
          <p className="text-2xl font-semibold text-mono">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

/* ───────── Page ───────── */

export default async function PersonnelPage() {
  const user = await requireRole(['SUPER_ADMIN', 'ADMIN', 'OPERATOR']).catch(() => null)
  if (!user) redirect('/dashboard')

  const orgId = user.organizationId
  const orgWhere = orgId ? { organizationId: orgId } : {}

  const [total, active, creditCount, shareholderCount] = await Promise.all([
    db.personnel.count({ where: { deletedAt: null, ...orgWhere } }),
    db.personnel.count({ where: { deletedAt: null, status: 'ACTIVE', ...orgWhere } }),
    db.creditRequest.count({ where: { status: 'APPROVED', ...orgWhere } }),
    db.personnel.count({ where: { deletedAt: null, isCooperativeMember: true, ...orgWhere } }),
  ])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت پرسنل</ToolbarTitle>
            <p className="text-sm text-muted-foreground">لیست و مدیریت پرسنل سازمان</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm">
              <KeenIcon icon="file-down" className="me-2 text-sm" />
              خروجی اکسل
            </Button>
            <Link href="/dashboard/personnel/bulk-import">
              <Button variant="secondary" size="sm">
                <KeenIcon icon="file-up" className="me-2 text-sm" />
                ورود دسته‌ای
              </Button>
            </Link>
            <Link href="/dashboard/personnel/create">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2 text-sm" />
                افزودن پرسنل
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        {/* ── KPI Cards ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 mb-5">
          <StatCard
            icon={Users}
            label="کل پرسنل"
            value={formatNum(total)}
            sub="نفر ثبت‌شده"
            color="text-primary bg-primary/10"
          />
          <StatCard
            icon={UserCheck}
            label="پرسنل فعال"
            value={formatNum(active)}
            sub={`از ${formatNum(total)} نفر`}
            color="text-green-600 bg-green-500/10"
          />
          <StatCard
            icon={CreditCard}
            label="اعتبار تأیید‌شده"
            value={formatNum(creditCount)}
            sub="اعتبار پرداخت‌شده"
            color="text-yellow-600 bg-yellow-500/10"
          />
          <StatCard
            icon={Award}
            label="اعضای تعاونی"
            value={formatNum(shareholderCount)}
            sub="پرسنل عضو تعاونی"
            color="text-destructive bg-destructive/10"
          />
        </div>

        <div className="space-y-5">
          <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
            <Suspense fallback={<Skeleton className="h-10 w-full" />}>
              <PersonnelFilters />
            </Suspense>
          </div>
          <Suspense fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
            </div>
          }>
            <PersonnelCards />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
