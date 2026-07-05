// Source: apps/mizban/app/dashboard/guests/groups/[id]/_components/group-members-table.tsx (فهرست ساده‌شده‌ی اعضا)
'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { mealLabels } from '@/lib/constants/meal'
import { useGateExit } from '@/hooks/use-gate'

const QUICK_HOURS = [1, 2, 3, 6, 12, 24]

type GroupMember = {
  id: string
  firstName: string
  lastName: string
  isSupervisor: boolean
  status: string
}

type GroupDetail = {
  id: string
  supervisor: (GroupMember & { id: string }) | null
  members: GroupMember[]
}

type ExitPerson = {
  id: string
  firstName: string
  lastName: string
  isSupervisor: boolean
  gender: string
}

type MissedMeal = { meal: string; windowStart: string | Date; windowEnd: string | Date }

export function GateExitDialog({
  open,
  onOpenChange,
  cardNumber,
  person,
  group,
  onDone,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  cardNumber: number
  person: ExitPerson
  group: GroupDetail | null
  onDone: () => void
}) {
  const [tab, setTab] = useState<'TEMPORARY' | 'FULL'>('TEMPORARY')
  const [hours, setHours] = useState(1)
  const [missedMeals, setMissedMeals] = useState<MissedMeal[] | null>(null)
  const [scope, setScope] = useState<'PERSON' | 'GROUP' | 'MEMBERS'>('PERSON')
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([])
  const [confirmFullExitOpen, setConfirmFullExitOpen] = useState(false)
  const gateExit = useGateExit()

  const allGroupPeople: GroupMember[] = group
    ? [...(group.supervisor ? [group.supervisor] : []), ...group.members].filter(
        (p) => p.status === 'ADMITTED'
      )
    : []

  function reset() {
    setTab('TEMPORARY')
    setHours(1)
    setMissedMeals(null)
    setScope('PERSON')
    setSelectedMemberIds([])
    setConfirmFullExitOpen(false)
  }

  function handleClose(o: boolean) {
    if (!o) reset()
    onOpenChange(o)
  }

  async function submitTemporary() {
    try {
      const res = await gateExit.mutateAsync({ cardNumber, mode: 'TEMPORARY', hoursUntilReturn: hours })
      setMissedMeals(res.data.missedMeals ?? [])
    } catch {
      // toast handled in hook
    }
  }

  async function submitFullExit() {
    try {
      await gateExit.mutateAsync({
        cardNumber,
        mode: 'FULL',
        scope,
        memberPersonIds: scope === 'MEMBERS' ? selectedMemberIds : undefined,
      })
      handleClose(false)
      onDone()
    } catch {
      // toast handled in hook
    }
  }

  function toggleMember(id: string) {
    setSelectedMemberIds((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]))
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              خروج — {person.firstName} {person.lastName}
              {person.isSupervisor ? ' (سرپرست)' : ''}
            </DialogTitle>
            <DialogDescription>کارت #{cardNumber}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Tabs value={tab} onValueChange={(v) => setTab(v as 'TEMPORARY' | 'FULL')}>
              <TabsList variant="button">
                <TabsTrigger value="TEMPORARY">خروج موقت</TabsTrigger>
                <TabsTrigger value="FULL">خروج کامل</TabsTrigger>
              </TabsList>

              <TabsContent value="TEMPORARY" className="space-y-4">
                <div className="space-y-2">
                  <Label>چند ساعت دیگر برمی‌گردد؟</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_HOURS.map((h) => (
                      <Button
                        key={h}
                        type="button"
                        size="sm"
                        variant={hours === h ? 'primary' : 'outline'}
                        onClick={() => setHours(h)}
                      >
                        {h} ساعت
                      </Button>
                    ))}
                  </div>
                  <Input
                    type="number"
                    min={1}
                    max={72}
                    value={hours}
                    onChange={(e) => setHours(Number(e.target.value))}
                    className="max-w-[120px]"
                  />
                </div>

                {missedMeals && missedMeals.length > 0 && (
                  <Alert variant="warning">
                    <AlertTitle>هشدار رسیدن به وعده‌ی غذایی</AlertTitle>
                    <AlertDescription>
                      این فرد به {missedMeals.map((m) => mealLabels[m.meal]).join('، ')} نمی‌رسد (پایان وعده قبل از
                      ساعت بازگشت تخمینی).
                    </AlertDescription>
                  </Alert>
                )}
                {missedMeals && missedMeals.length === 0 && (
                  <Alert variant="success">
                    <AlertTitle>به همه‌ی وعده‌ها می‌رسد</AlertTitle>
                  </Alert>
                )}
              </TabsContent>

              <TabsContent value="FULL" className="space-y-4">
                <RadioGroup value={scope} onValueChange={(v) => setScope(v as typeof scope)}>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="PERSON" id="scope-person" />
                    <Label htmlFor="scope-person">فقط همین فرد</Label>
                  </div>
                  {group && (
                    <>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="GROUP" id="scope-group" />
                        <Label htmlFor="scope-group">کل گروه ({allGroupPeople.length} نفر)</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="MEMBERS" id="scope-members" />
                        <Label htmlFor="scope-members">چند نفر خاص از گروه</Label>
                      </div>
                    </>
                  )}
                </RadioGroup>

                {scope === 'MEMBERS' && (
                  <div className="max-h-52 space-y-1.5 overflow-y-auto rounded-md border border-border p-2">
                    {allGroupPeople.map((m) => (
                      <label key={m.id} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={selectedMemberIds.includes(m.id)}
                          onCheckedChange={() => toggleMember(m.id)}
                        />
                        {m.firstName} {m.lastName}
                        {m.isSupervisor ? ' (سرپرست)' : ''}
                      </label>
                    ))}
                  </div>
                )}

                {scope === 'PERSON' && person.isSupervisor && (
                  <Alert variant="warning">
                    <AlertDescription>سرپرست انتخاب شده؛ آیا مطمئنید؟</AlertDescription>
                  </Alert>
                )}
              </TabsContent>
            </Tabs>
          </DialogBody>
          <DialogFooter>
            {tab === 'TEMPORARY' ? (
              missedMeals === null ? (
                <Button onClick={submitTemporary} disabled={gateExit.isPending}>
                  ثبت خروج موقت
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    handleClose(false)
                    onDone()
                  }}
                >
                  متوجه شدم
                </Button>
              )
            ) : (
              <Button
                variant="destructive"
                disabled={gateExit.isPending || (scope === 'MEMBERS' && selectedMemberIds.length === 0)}
                onClick={() => setConfirmFullExitOpen(true)}
              >
                ثبت خروج کامل
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmFullExitOpen} onOpenChange={setConfirmFullExitOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>خروج کامل تایید می‌شود؟</AlertDialogTitle>
            <AlertDialogDescription>کارت‌های این افراد باطل می‌شود و دیگر برای ورود در گیت معتبر نیست.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmFullExitOpen(false)
                submitFullExit()
              }}
            >
              تایید و ثبت خروج
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
