// Source: apps/mizban/app/dashboard/events/_components/events-table.tsx (ساختار Card نمایشی)
'use client'

import { useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { ageGroupLabels, genderLabels } from '@/lib/constants/person'
import { MemberForm } from './member-form'

type Supervisor = {
  firstName: string
  lastName: string
  nationalCode: string | null
  mobile: string | null
  gender: string
}

type Member = {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  gender: string
  ageGroup: string
  relationToSupervisor: string | null
  isSupervisor: boolean
}

export function ExistingGroupCard({
  group,
  justCreated = false,
}: {
  group: { id: string; code: number; supervisor: unknown; members: unknown[] }
  justCreated?: boolean
}) {
  const supervisor = group.supervisor as Supervisor | null
  const allMembers = (group.members as Member[]) ?? []
  const [members, setMembers] = useState<Member[]>(allMembers.filter((m) => !m.isSupervisor))
  const [showForm, setShowForm] = useState(false)

  return (
    <div className="space-y-3">
      {justCreated ? (
        <Alert variant="success">
          <AlertTitle>گروه و سرپرست ثبت شد</AlertTitle>
          <AlertDescription>اکنون می‌توانید اعضای گروه را اضافه کنید.</AlertDescription>
        </Alert>
      ) : (
        <Alert variant="warning">
          <AlertTitle>این کد ملی قبلاً ثبت شده است</AlertTitle>
          <AlertDescription>رکورد موجود گروه شماره {group.code} نمایش داده می‌شود؛ دوباره ثبت نمی‌شود (BR-02).</AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>گروه شماره {group.code}</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {supervisor && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <span>سرپرست: <span className="font-medium">{supervisor.firstName} {supervisor.lastName}</span></span>
              <span>کد ملی: <span className="font-mono">{supervisor.nationalCode}</span></span>
              <span>موبایل: <span className="font-mono">{supervisor.mobile}</span></span>
              <Badge variant="secondary">{genderLabels[supervisor.gender]}</Badge>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-muted-foreground">اعضای گروه ({members.length})</p>
              {!showForm && (
                <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(true)}>
                  <KeenIcon icon="plus" className="me-1 text-xs" />
                  افزودن عضو
                </Button>
              )}
            </div>

            {members.length > 0 && (
              <ul className="space-y-1.5">
                {members.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-border px-3 py-2">
                    <span className="font-medium">{m.firstName} {m.lastName}</span>
                    <Badge variant="secondary">{genderLabels[m.gender]}</Badge>
                    <Badge variant={m.ageGroup === 'UNDER_10' ? 'outline' : 'secondary'}>{ageGroupLabels[m.ageGroup]}</Badge>
                    {m.relationToSupervisor && <span className="text-muted-foreground">{m.relationToSupervisor}</span>}
                    {m.nationalCode && <span className="font-mono text-muted-foreground">{m.nationalCode}</span>}
                  </li>
                ))}
              </ul>
            )}

            {showForm && (
              <MemberForm
                groupId={group.id}
                onCancel={() => setShowForm(false)}
                onAdded={(member) => {
                  setMembers((prev) => [...prev, member as Member])
                  setShowForm(false)
                }}
              />
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
