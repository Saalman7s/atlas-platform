// کارت «اطلاعات شغلی» — Source: `~/projects/shaback/frontend/app/(protected)/
// account/home/edit-profile/components/work.tsx` (Card + جدول «شرکت/سمت/تاریخ
// شروع» + منوی ویرایش).
// upstream: vendor/metronic/metronic-tailwind-html-demos/dist/html/demo1/account/home/settings-sidebar.html
// (بلوک «Work»).
//
// drift ها:
//  1) داده واقعی است و از `Membership` می‌آید (محیط کاری، نقش، عنوان شغلی، کد
//     پرسنلی، واحدها، تاریخ عضویت) — در شبک این کارت مقدار ثابت نشان می‌داد.
//  2) **فقط‌خواندنی**: نقش و کد پرسنلی و عنوان شغلی را مالک/ادمین در
//     `/dashboard/users` تغییر می‌دهد (`PATCH /api/users/[id]` که صریحاً
//     ویرایش عضویت خود کاربر را رد می‌کند). پس این‌جا فرم ویرایش نمی‌گذاریم —
//     دکمه‌ای که قطعاً خطای ۴۰۰ می‌دهد بدتر از نبودنش است.
import { Badge, Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableRow } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { ORG_UNIT_LABELS, WORKSPACE_ROLE_LABELS } from '../../../org-chart/_strings'
import type { AccountData } from '../../_components/load-account'

const DEPLOYMENT_LABELS: Record<string, string> = {
  SAAS: 'ابری',
  ON_PREMISE: 'نصب درون‌سازمانی',
}

export function WorkInfo({ membership }: { membership: AccountData['membership'] }) {
  if (!membership) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>اطلاعات شغلی</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-secondary-foreground">
            حساب شما عضو هیچ محیط کاری نیست، پس اطلاعات شغلی ندارد.
          </p>
        </CardContent>
      </Card>
    )
  }

  const rows: { label: string; value: React.ReactNode }[] = [
    { label: 'محیط کاری', value: membership.workspace.name },
    { label: 'نقش', value: WORKSPACE_ROLE_LABELS[membership.role] ?? membership.role },
    { label: 'عنوان شغلی', value: membership.jobTitle ?? '—' },
    { label: 'کد پرسنلی', value: membership.staffCode ?? '—' },
    {
      label: 'واحدها',
      value:
        membership.units.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {membership.units.map((u) => (
              <Badge key={u.unit} variant={u.isLead ? 'primary' : 'secondary'} appearance="light" size="sm">
                {ORG_UNIT_LABELS[u.unit] ?? u.unit}
                {u.isLead ? ' (مسئول)' : ''}
              </Badge>
            ))}
          </div>
        ) : (
          '—'
        ),
    },
    { label: 'نوع استقرار', value: DEPLOYMENT_LABELS[membership.workspace.deploymentKind] ?? membership.workspace.deploymentKind },
    { label: 'تاریخ عضویت', value: toJalali(membership.joinedAt) },
  ]

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>اطلاعات شغلی</CardTitle>
        <span className="text-xs text-secondary-foreground">تغییر این مقادیر کار مالک یا مدیر محیط کاری است</span>
      </CardHeader>
      <CardContent className="p-0 pb-3">
        <Table className="align-middle text-sm">
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.label} className="border-0">
                <TableCell className="min-w-28 py-2.5 font-normal text-secondary-foreground">
                  {row.label}
                </TableCell>
                <TableCell className="py-2.5 text-sm text-mono">{row.value}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
