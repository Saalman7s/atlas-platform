// Source: apps/mizban/app/dashboard/events/_components/events-table.tsx (ساختار Card نمایشی)
'use client'

import { useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { ageGroupLabels, genderLabels } from '@/bonyad/lib/hosting/constants/person'
import { vehicleTypeLabels } from '@/bonyad/lib/hosting/constants/vehicle'
import { VehiclePlate } from '@/bonyad/components/common/vehicle-plate'
import { PersonStatusBadge } from '@/bonyad/components/common/person-status-badge'
import { GuestEditSheet, type GuestEditData } from '@/bonyad/components/common/guest-edit-sheet'
import { DeletePersonDialog } from '@/bonyad/components/common/delete-person-dialog'
import { useAssignCards, useReassignLostCard, useRemoveVehicle, useAdmitGroup, useExitPerson } from '@/bonyad/hooks/use-reception'
import { MemberForm } from '@/bonyad/components/common/member-form'
import { VehicleForm } from './vehicle-form'
import { ManualCardIssueDialog } from './manual-card-issue-dialog'
import { GroupScheduleCard, type GroupScheduleInfo } from '@/app/dashboard/hosting/guests/groups/[id]/_components/group-schedule-card'

type CardInfo = { number: number; status: string } | null

type Supervisor = {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  mobile: string | null
  gender: string
  ageGroup: string
  status: string
  province?: string | null
  city?: string | null
  address?: string | null
  idDocType?: string | null
  photoUrl?: string | null
  card?: CardInfo
}

type Member = {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  gender: string
  ageGroup: string
  status: string
  relationToSupervisor: string | null
  isSupervisor: boolean
  photoUrl?: string | null
  card?: CardInfo
}

type Vehicle = {
  id: string
  type: string
  carLeftDigits?: string | null
  carLetter?: string | null
  carRightDigits?: string | null
  carRegionCode?: string | null
  motoTopDigits?: string | null
  motoBottomDigits?: string | null
  note?: string | null
}

function PersonAvatar({ person }: { person: { id: string; photoUrl?: string | null } }) {
  if (!person.photoUrl) return null
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/hosting/reception/persons/${person.id}/photo`}
      alt=""
      className="size-8 rounded-full object-cover border border-border"
    />
  )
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
  eventStartDate,
  eventEndDate,
  eventStartSlot,
  eventEndSlot,
}: {
  group: {
    id: string
    code: number
    supervisor: unknown
    members: unknown[]
    vehicles?: unknown[]
    entryDate: string | Date | null
    entrySlot: string | null
    exitDate: string | Date | null
    exitSlot: string | null
  }
  justCreated?: boolean
  eventStartDate: string
  eventEndDate: string
  eventStartSlot: string
  eventEndSlot: string
}) {
  const [supervisor, setSupervisor] = useState<Supervisor | null>(group.supervisor as Supervisor | null)
  const allMembers = (group.members as Member[]) ?? []
  const [members, setMembers] = useState<Member[]>(allMembers.filter((m) => !m.isSupervisor))
  const [vehicles, setVehicles] = useState<Vehicle[]>((group.vehicles as Vehicle[]) ?? [])
  const [schedule, setSchedule] = useState<GroupScheduleInfo>({
    entryDate: group.entryDate,
    entrySlot: group.entrySlot,
    exitDate: group.exitDate,
    exitSlot: group.exitSlot,
  })
  const [showForm, setShowForm] = useState(false)
  const [showVehicleForm, setShowVehicleForm] = useState(false)
  const [editingGuest, setEditingGuest] = useState<GuestEditData | null>(null)
  const [deletingMemberId, setDeletingMemberId] = useState<string | null>(null)
  const [manualIssueOpen, setManualIssueOpen] = useState(false)
  const assignCards = useAssignCards(group.id)
  const removeVehicle = useRemoveVehicle()
  const admitGroup = useAdmitGroup(group.id)
  const exitPerson = useExitPerson()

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

  const pendingCardCandidates = [
    ...(supervisor ? [supervisor] : []),
    ...members,
  ].filter((p): p is Supervisor | Member => p.ageGroup === 'OVER_10' && !p.card)

  const isRegistered = supervisor?.status === 'REGISTERED'

  function applyEditedGuest(id: string, data: { firstName: string; lastName: string; gender: string; ageGroup: string; nationalCode?: string; mobile?: string; relationToSupervisor?: string }) {
    if (supervisor && supervisor.id === id) {
      setSupervisor({ ...supervisor, ...data, nationalCode: data.nationalCode ?? supervisor.nationalCode, mobile: data.mobile ?? supervisor.mobile })
      return
    }
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...data, nationalCode: data.nationalCode ?? m.nationalCode } : m)))
  }

  return (
    <div className="space-y-3">
      {justCreated ? (
        <Alert variant="success">
          <AlertTitle>گروه و سرپرست ثبت شد</AlertTitle>
          <AlertDescription>اکنون می‌توانید اعضای گروه را اضافه کنید.</AlertDescription>
        </Alert>
      ) : isRegistered ? (
        <Alert variant="info">
          <AlertTitle>این میهمان ثبت‌نام آنلاین انجام داده است</AlertTitle>
          <AlertDescription>
            اطلاعات زیر را بررسی و در صورت نیاز ویرایش کنید؛ سپس گروه را پذیرش نمایید.
          </AlertDescription>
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
          {isRegistered ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={admitGroup.isPending}
              onClick={() =>
                admitGroup.mutate(undefined, {
                  onSuccess: (res) => applyAssignedGroup(res.data.group),
                })
              }
            >
              <KeenIcon icon="check" className="me-1 text-xs" />
              تایید و پذیرش
            </Button>
          ) : pendingCardCount > 0 && (
            <div className="flex items-center gap-2">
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
                صدور خودکار ({pendingCardCount} نفر)
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => setManualIssueOpen(true)}>
                <KeenIcon icon="scan-barcode" className="me-1 text-xs" />
                صدور دستی
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {supervisor && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <PersonAvatar person={supervisor} />
              <span>سرپرست: <span className="font-medium">{supervisor.firstName} {supervisor.lastName}</span></span>
              <span>کد ملی: <span className="font-mono">{supervisor.nationalCode}</span></span>
              <span>موبایل: <span className="font-mono">{supervisor.mobile}</span></span>
              <Badge variant="secondary">{genderLabels[supervisor.gender]}</Badge>
              <PersonCardStatus person={supervisor} onReassigned={reassignPersonCard} />
            </div>
          )}

          <GroupScheduleCard
            groupId={group.id}
            schedule={schedule}
            eventStartDate={eventStartDate}
            eventEndDate={eventEndDate}
            eventStartSlot={eventStartSlot}
            eventEndSlot={eventEndSlot}
            onUpdated={setSchedule}
          />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-muted-foreground">خودروها ({vehicles.length})</p>
              {!showVehicleForm && (
                <Button type="button" variant="outline" size="sm" onClick={() => setShowVehicleForm(true)}>
                  <KeenIcon icon="plus" className="me-1 text-xs" />
                  افزودن خودرو
                </Button>
              )}
            </div>

            {vehicles.length > 0 && (
              <ul className="space-y-1.5">
                {vehicles.map((v) => (
                  <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-border px-3 py-2">
                    <Badge variant="secondary">{vehicleTypeLabels[v.type]}</Badge>
                    {v.type === 'CAR' ? (
                      <VehiclePlate
                        type="CAR"
                        carLeftDigits={v.carLeftDigits}
                        carLetter={v.carLetter}
                        carRightDigits={v.carRightDigits}
                        carRegionCode={v.carRegionCode}
                      />
                    ) : (
                      <VehiclePlate type="MOTORCYCLE" motoTopDigits={v.motoTopDigits} motoBottomDigits={v.motoBottomDigits} />
                    )}
                    {v.note && <span className="text-muted-foreground">{v.note}</span>}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={removeVehicle.isPending}
                      onClick={() =>
                        removeVehicle.mutate(v.id, {
                          onSuccess: () => setVehicles((prev) => prev.filter((x) => x.id !== v.id)),
                        })
                      }
                    >
                      حذف
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            {showVehicleForm && (
              <VehicleForm
                groupId={group.id}
                onCancel={() => setShowVehicleForm(false)}
                onAdded={(vehicle) => {
                  setVehicles((prev) => [...prev, vehicle as Vehicle])
                  setShowVehicleForm(false)
                }}
              />
            )}
          </div>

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
                    <PersonAvatar person={m} />
                    <span className="font-medium">{m.firstName} {m.lastName}</span>
                    <Badge variant="secondary">{genderLabels[m.gender]}</Badge>
                    <Badge variant={m.ageGroup === 'UNDER_10' ? 'outline' : 'secondary'}>{ageGroupLabels[m.ageGroup]}</Badge>
                    {m.relationToSupervisor && <span className="text-muted-foreground">{m.relationToSupervisor}</span>}
                    {m.nationalCode && <span className="font-mono text-muted-foreground">{m.nationalCode}</span>}
                    {m.ageGroup === 'OVER_10' && <PersonCardStatus person={m} onReassigned={reassignPersonCard} />}
                    {m.status !== 'CANCELLED' && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => setDeletingMemberId(m.id)}>
                        حذف
                      </Button>
                    )}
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

      <ManualCardIssueDialog
        open={manualIssueOpen}
        onOpenChange={setManualIssueOpen}
        candidates={pendingCardCandidates}
        onAssigned={reassignPersonCard}
      />

      <DeletePersonDialog
        personId={deletingMemberId}
        open={deletingMemberId !== null}
        onOpenChange={(o) => !o && setDeletingMemberId(null)}
        onDeleted={() => setMembers((prev) => prev.filter((m) => m.id !== deletingMemberId))}
      />
    </div>
  )
}
