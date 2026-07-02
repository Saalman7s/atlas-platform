// Source: apps/mizban/app/dashboard/events/_components/events-table.tsx (ساختار Card نمایشی)
'use client'

import { useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { ageGroupLabels, genderLabels } from '@/lib/constants/person'
import { useAssignCards, useReassignLostCard } from '@/hooks/use-reception'
import { MemberForm } from './member-form'

type CardInfo = { number: number; status: string } | null

type Supervisor = {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  mobile: string | null
  gender: string
  ageGroup: string
  card?: CardInfo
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
  card?: CardInfo
}

function PersonCardStatus({
  person,
  onReassigned,
}: {
  person: { id: string; card?: CardInfo }
  onReassigned: (personId: string, card: CardInfo) => void
}) {
  const reassign = useReassignLostCard()

  if (person.card) {
    return (
      <div className="flex items-center gap-1.5">
        <Badge variant="primary">کارت #{person.card.number}</Badge>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={reassign.isPending}
          onClick={() =>
            reassign.mutate(person.id, {
              onSuccess: (res) => onReassigned(person.id, res.data),
            })
          }
        >
          گم شد؟ صدور مجدد
        </Button>
      </div>
    )
  }
  return <Badge variant="outline">بدون کارت</Badge>
}

export function ExistingGroupCard({
  group,
  justCreated = false,
}: {
  group: { id: string; code: number; supervisor: unknown; members: unknown[] }
  justCreated?: boolean
}) {
  const [supervisor, setSupervisor] = useState<Supervisor | null>(group.supervisor as Supervisor | null)
  const allMembers = (group.members as Member[]) ?? []
  const [members, setMembers] = useState<Member[]>(allMembers.filter((m) => !m.isSupervisor))
  const [showForm, setShowForm] = useState(false)
  const assignCards = useAssignCards(group.id)

  function applyAssignedGroup(updatedGroup: { supervisor: unknown; members: unknown[] }) {
    const newSupervisor = updatedGroup.supervisor as Supervisor | null
    const newMembers = ((updatedGroup.members as Member[]) ?? []).filter((m) => !m.isSupervisor)
    setSupervisor(newSupervisor)
    setMembers(newMembers)
  }

  function reassignPersonCard(personId: string, card: CardInfo) {
    if (supervisor && supervisor.id === personId) {
      setSupervisor({ ...supervisor, card })
      return
    }
    setMembers((prev) => prev.map((m) => (m.id === personId ? { ...m, card } : m)))
  }

  const pendingCardCount =
    (supervisor && supervisor.ageGroup === 'OVER_10' && !supervisor.card ? 1 : 0) +
    members.filter((m) => m.ageGroup === 'OVER_10' && !m.card).length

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
          {pendingCardCount > 0 && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={assignCards.isPending}
              onClick={() =>
                assignCards.mutate(undefined, {
                  onSuccess: (res) => applyAssignedGroup(res.data.group),
                })
              }
            >
              <KeenIcon icon="tag" className="me-1 text-xs" />
              صدور کارت ({pendingCardCount} نفر)
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {supervisor && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <span>سرپرست: <span className="font-medium">{supervisor.firstName} {supervisor.lastName}</span></span>
              <span>کد ملی: <span className="font-mono">{supervisor.nationalCode}</span></span>
              <span>موبایل: <span className="font-mono">{supervisor.mobile}</span></span>
              <Badge variant="secondary">{genderLabels[supervisor.gender]}</Badge>
              <PersonCardStatus person={supervisor} onReassigned={reassignPersonCard} />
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
                    {m.ageGroup === 'OVER_10' && <PersonCardStatus person={m} onReassigned={reassignPersonCard} />}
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
