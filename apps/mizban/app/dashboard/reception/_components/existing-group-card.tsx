// Source: apps/mizban/app/dashboard/events/_components/events-table.tsx (ساختار Card نمایشی)
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { genderLabels } from '@/lib/constants/person'

type Supervisor = {
  firstName: string
  lastName: string
  nationalCode: string | null
  mobile: string | null
  gender: string
}

export function ExistingGroupCard({ group }: { group: { code: number; supervisor: unknown; members: unknown[] } }) {
  const supervisor = group.supervisor as Supervisor | null
  const memberCount = Array.isArray(group.members) ? group.members.length : 0

  return (
    <div className="space-y-3">
      <Alert variant="warning">
        <AlertTitle>این کد ملی قبلاً ثبت شده است</AlertTitle>
        <AlertDescription>رکورد موجود گروه شماره {group.code} نمایش داده می‌شود؛ دوباره ثبت نمی‌شود (BR-02).</AlertDescription>
      </Alert>
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>گروه شماره {group.code}</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {supervisor && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <span>سرپرست: <span className="font-medium">{supervisor.firstName} {supervisor.lastName}</span></span>
              <span>کد ملی: <span className="font-mono">{supervisor.nationalCode}</span></span>
              <span>موبایل: <span className="font-mono">{supervisor.mobile}</span></span>
              <Badge variant="secondary">{genderLabels[supervisor.gender]}</Badge>
            </div>
          )}
          <p className="text-muted-foreground">تعداد اعضا: {memberCount}</p>
          {/* TODO: F1-3 — افزودن/مدیریت اعضای گروه در همین صفحه */}
        </CardContent>
      </Card>
    </div>
  )
}
