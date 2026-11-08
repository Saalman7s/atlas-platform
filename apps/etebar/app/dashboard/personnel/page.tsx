import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Users, UserCheck, CreditCard, FileText } from 'lucide-react'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { Card, CardContent } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Alert, AlertIcon, AlertContent, AlertTitle, AlertDescription, AlertToolbar } from '@atlas/ui'
import type { AtlasRole } from '@atlas/auth'
import { getOrgFilter } from '@/lib/api-helpers'
import { IDENTITY_ADMIN_ROLES } from '@/lib/identity/settings'
import { PersonnelFilters } from './_components/personnel-filters'
import { PersonnelCards } from './_components/personnel-cards'
import { RosterImportActions } from './_components/roster-import-actions'
import { ROSTER_IMPORT_ROLES } from '@/lib/personnel/roster-import/server'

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

  // صف تأیید ثبت‌نام خارج از فهرست (§۷.۴) — همان فیلتر سازمانی `GET /api/personnel/registration-approvals`
  // تا عدد نوار با فهرست صف یکی باشد؛ فقط IDENTITY_ADMIN_ROLES (ETB-M17).
  const canReviewRegistrations = IDENTITY_ADMIN_ROLES.includes(user.role as AtlasRole)
  const approvalOrgFilter = getOrgFilter(user)

  const [total, active, creditCount, activeIntroCount, pendingRegistrations] = await Promise.all([
    db.personnel.count({ where: { deletedAt: null, ...orgWhere } }),
    db.personnel.count({ where: { deletedAt: null, status: 'ACTIVE', ...orgWhere } }),
    db.creditRequest.count({ where: { status: 'APPROVED', ...orgWhere } }),
    db.introduction.count({ where: { status: 'ACTIVE', ...orgWhere } }),
    canReviewRegistrations
      ? db.personnel.count({
          where: {
            registrationApprovalStatus: 'PENDING',
            deletedAt: null,
            ...(approvalOrgFilter ? { organizationId: approvalOrgFilter } : {}),
          },
        })
      : Promise.resolve(0),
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
            {ROSTER_IMPORT_ROLES.includes(user.role) && <RosterImportActions />}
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
        {pendingRegistrations > 0 && (
          <Alert variant="warning" appearance="light" className="mb-5" data-testid="pending-registrations-alert">
            <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
            <AlertContent>
              <AlertTitle>{formatNum(pendingRegistrations)} ثبت‌نام منتظر تأیید</AlertTitle>
              <AlertDescription>
                افراد خارج از فهرست پرسنل ثبت‌نام کرده‌اند و تا تأیید شما نمی‌توانند وارد شوند.
              </AlertDescription>
            </AlertContent>
            <AlertToolbar>
              <Link href="/dashboard/personnel/registration-approvals">
                <Button variant="outline" size="sm">بررسی صف</Button>
              </Link>
            </AlertToolbar>
          </Alert>
        )}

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
            icon={FileText}
            label="معرفی‌نامه فعال"
            value={formatNum(activeIntroCount)}
            sub="معرفی‌نامه در جریان"
            color="text-blue-600 bg-blue-500/10"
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
