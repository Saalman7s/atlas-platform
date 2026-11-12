// صفحه‌ی «سازمان» — جانشین `company-profile` ی شبک (کارت: «پروفایل سازمان،
// به‌جای company»).
//
// Source: `~/projects/shaback/frontend/app/(protected)/account/home/
// company-profile/components/branding.tsx` (تنها کارت آن صفحه).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/company-profile.html
//
// drift ها:
//  1) بالای صفحه کارت «شناسنامه‌ی سازمان» با داده‌ی واقعی `Workspace` اضافه شد
//     (نام، شناسه‌ی یکتا، رسته‌ی شغلی، نوع استقرار، شمار اعضا و واحدهای فعال).
//     شبک چنین کارتی نداشت — صفحه‌اش تماماً برندینگ نمایشی بود.
//  2) `Branding` ی شبک (آپلود لوگو، رنگ برند، سه چک‌باکس گزارش) در خودِ شبک هم
//     زیر `ComingSoonOverlay` بود و هیچ API نداشت ⇒ این‌جا کارت «به‌زودی» ی
//     یکدست `@atlas/ui` جایش را گرفت، بی تصویر و رنگِ ساختگی.
//     `Workspace.logoUrl` در schema هست ولی هیچ مسیر آپلودی ندارد.
//     TODO(smart-org account): آپلود لوگو با `@atlas/s3` + `PATCH /api/workspace`.
import Link from 'next/link'
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, ComingSoon, KeenIcon, StatTile, Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { ORG_UNIT_LABELS } from '../../org-chart/_strings'
import { loadAccount } from '../_components/load-account'

export const metadata = { title: 'سازمان' }
export const dynamic = 'force-dynamic'

const WORKSPACE_KIND_LABELS: Record<string, string> = {
  ORGANIZATION: 'سازمان',
  PERSONAL: 'کارگاه شخصی',
}

const DEPLOYMENT_LABELS: Record<string, string> = {
  SAAS: 'ابری',
  ON_PREMISE: 'نصب درون‌سازمانی',
}

export default async function AccountOrganizationPage() {
  const sessionUser = await requireAuth()
  const account = await loadAccount(sessionUser.id, sessionUser.membershipId)
  const membership = account?.membership

  if (!membership) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <KeenIcon icon="information-2" className="text-3xl text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">حساب شما عضو هیچ محیط کاری نیست.</p>
          <p className="max-w-md text-xs text-secondary-foreground">
            پروفایل سازمان به عضویت در یک محیط کاری وابسته است.
          </p>
        </CardContent>
      </Card>
    )
  }

  const workspace = membership.workspace

  const [memberCount, leadCount, activeUnits] = await Promise.all([
    db.membership.count({ where: { workspaceId: workspace.id, isActive: true } }),
    db.membershipUnit.count({
      where: { isLead: true, membership: { workspaceId: workspace.id, isActive: true } },
    }),
    db.membershipUnit.groupBy({
      by: ['unit'],
      where: { membership: { workspaceId: workspace.id, isActive: true } },
      _count: { _all: true },
    }),
  ])

  const identityRows: { label: string; value: React.ReactNode }[] = [
    { label: 'نام سازمان', value: workspace.name },
    {
      label: 'شناسه‌ی یکتا',
      value: (
        <span className="font-mono" dir="ltr">
          {workspace.slug}
        </span>
      ),
    },
    { label: 'نوع محیط کاری', value: WORKSPACE_KIND_LABELS[workspace.kind] ?? workspace.kind },
    { label: 'رسته‌ی شغلی', value: workspace.businessCategoryName ?? '—' },
    { label: 'نوع استقرار', value: DEPLOYMENT_LABELS[workspace.deploymentKind] ?? workspace.deploymentKind },
    {
      label: 'وضعیت',
      value: (
        <Badge variant={workspace.isActive ? 'success' : 'destructive'} appearance="light" size="sm">
          {workspace.isActive ? 'فعال' : 'غیرفعال'}
        </Badge>
      ),
    },
    { label: 'تاریخ ایجاد', value: toJalali(workspace.createdAt) },
  ]

  return (
    <div className="grid grid-cols-1 gap-5 lg:gap-7.5">
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4 lg:gap-7.5">
        <StatTile label="اعضای فعال" value={memberCount.toLocaleString('fa-IR')} />
        <StatTile label="واحدهای فعال" value={activeUnits.length.toLocaleString('fa-IR')} />
        <StatTile label="مسئولان واحد" value={leadCount.toLocaleString('fa-IR')} />
        <StatTile
          label="واحدهای تعریف‌شده‌ی پلتفرم"
          value={Object.keys(ORG_UNIT_LABELS).length.toLocaleString('fa-IR')}
          hint="فهرست ثابت واحدهای سازمانی"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 lg:gap-7.5">
        <Card className="min-w-full">
          <CardHeader>
            <CardTitle>شناسنامه‌ی سازمان</CardTitle>
            <span className="text-xs text-secondary-foreground">تغییر این مقادیر کار مدیریت پلتفرم است</span>
          </CardHeader>
          <CardContent className="p-0 pb-3">
            <Table className="align-middle text-sm">
              <TableBody>
                {identityRows.map((row) => (
                  <TableRow key={row.label} className="border-0">
                    <TableCell className="min-w-32 py-2.5 font-normal text-secondary-foreground">
                      {row.label}
                    </TableCell>
                    <TableCell className="py-2.5 text-sm text-mono break-all">{row.value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:gap-7.5">
          <Card>
            <CardHeader>
              <CardTitle>واحدهای فعال سازمان</CardTitle>
            </CardHeader>
            <CardContent>
              {activeUnits.length === 0 ? (
                <p className="text-sm text-secondary-foreground">
                  هنوز هیچ عضوی به واحدی منتسب نشده است.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {activeUnits
                    .slice()
                    .sort((a, b) => b._count._all - a._count._all)
                    .map((u) => (
                      <Badge key={String(u.unit)} variant="secondary" appearance="light" size="sm">
                        {ORG_UNIT_LABELS[String(u.unit)] ?? String(u.unit)} ·{' '}
                        {u._count._all.toLocaleString('fa-IR')}
                      </Badge>
                    ))}
                </div>
              )}
              <div className="mt-4">
                <Button mode="link" underlined="dashed" asChild>
                  <Link href="/dashboard/org-chart">چارت سازمانی</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <ComingSoon
            variant="card"
            icon="color-swatch"
            title="برندینگ سازمان"
            description="لوگو، رنگ سازمانی و سربرگ اسناد — همان چیزی که روی سند چاپی و ایمیل خروجی دیده می‌شود."
            bullets={[
              'آپلود لوگو و نشان سازمان',
              'رنگ سازمانی برای سربرگ اسناد',
              'سربرگ و پانویس خروجی PDF',
            ]}
          />
        </div>
      </div>
    </div>
  )
}
