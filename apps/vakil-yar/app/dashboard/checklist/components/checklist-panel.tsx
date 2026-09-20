'use client'

import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Checkbox,
  Progress,
  KeenIcon,
  StatTile,
  Label,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetBody,
  SheetFooter,
  EmptyState,
} from '@atlas/ui'
import { JalaliDatePicker, toJalali } from '@atlas/persian-date'
// فقط import type — این کامپوننت 'use client' است. import مقداری از '@/lib/db' نمونه‌سازی
// PrismaPg را به باندل کلاینت می‌کشد و صفحه با «Module not found: Can't resolve 'dns'»
// می‌شکند، در حالی که tsc پاک می‌ماند (باگ مستندشده‌ی S1-N، رجوع به sprint1-remaining.md بند ۲).
import type { ChecklistItem } from '@/lib/db'

const toFa = (n: number | string) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

// dueDate/createdAt از سرور (props اولیه‌ی صفحه) Date واقعی می‌آیند، از fetch بعدی رشته‌ی
// ISO — هر دو را می‌پذیریم (همان الگوی SessionRow در case-sessions-panel.tsx)
type ChecklistItemRow = Omit<ChecklistItem, 'dueDate' | 'createdAt'> & {
  dueDate: string | Date | null
  createdAt: string | Date
  membership: { user: { fullName: string } }
  assignedByMembership: { user: { fullName: string } } | null
  case: { id: string; caseNumber: string; subject: string } | null
}

type CaseOption = { id: string; caseNumber: string; subject: string }
type TraineeOption = { id: string; fullName: string }

const NO_CASE = 'NONE'

export function ChecklistPanel({
  initialAssigned,
  initialPersonal,
  canManageTasks,
  canManageChecklist,
  cases,
  trainees,
}: {
  initialAssigned: ChecklistItemRow[]
  initialPersonal: ChecklistItemRow[]
  canManageTasks: boolean
  canManageChecklist: boolean
  cases: CaseOption[]
  trainees: TraineeOption[]
}) {
  const [now] = useState(() => Date.now())
  const [assigned, setAssigned] = useState(initialAssigned)
  const [personal, setPersonal] = useState(initialPersonal)

  const [assignOpen, setAssignOpen] = useState(false)
  const [personalOpen, setPersonalOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const [assignForm, setAssignForm] = useState({ title: '', dueDate: '', caseId: NO_CASE, traineeMembershipId: '' })
  const [personalForm, setPersonalForm] = useState({ title: '', dueDate: '', caseId: NO_CASE })

  /**
   * فرمول درصد پیشرفت/عقب‌ماندگی (S1-L) — فقط روی «اقدامات» (assigned — یعنی
   * assignedByMembershipId پر است)، نه چک‌لیست شخصی؛ چک‌لیست شخصی مهلت سرپرستی ندارد
   * و به همین دلیل عمداً از این محاسبه بیرون است (کارت جدا، بدون درصد عقب‌ماندگی).
   *
   * درصد پیشرفت = تعداد تیک‌خورده ÷ کل اقدامات.
   *
   * درصد زمان سپری‌شده — برای هر اقدامِ دارای مهلت به‌صورت جداگانه محاسبه می‌شود:
   *   (اکنون − createdAt) ÷ (dueDate − createdAt) × ۱۰۰، کران‌بندی‌شده در [۰, ۱۰۰]
   *   (مبدأ = createdAt، مقصد = dueDate — پیشنهاد خودِ spec). اقدامات بدون dueDate در
   *   این میانگین شرکت نمی‌کنند چون مبدأ/مقصدی برایشان تعریف نشده.
   *   عدد نهایی «درصد زمان سپری‌شده» میانگین همین درصدها روی همه‌ی اقدامات دارای مهلت است.
   *
   * درصد عقب‌ماندگی = درصد زمان سپری‌شده − درصد پیشرفت (اگر منفی شد یعنی جلوتر از
   * برنامه‌ایم → صفر گزارش می‌شود، نه عدد منفی).
   */
  const { progress, elapsed, lag, doneCount, overdueCount, total } = useMemo(() => {
    const totalCount = assigned.length
    const doneItems = assigned.filter((i) => i.done)
    const progressPct = totalCount ? Math.round((doneItems.length / totalCount) * 100) : 0

    const withDueDate = assigned.filter((i) => i.dueDate !== null)
    const elapsedPct = withDueDate.length
      ? Math.round(
          withDueDate.reduce((sum, i) => {
            if (!i.dueDate) return sum // فقط برای narrowing تایپ — withDueDate از قبل فیلتر شده
            const start = new Date(i.createdAt).getTime()
            const end = new Date(i.dueDate).getTime()
            const pct = end <= start ? 100 : ((now - start) / (end - start)) * 100
            return sum + Math.min(100, Math.max(0, pct))
          }, 0) / withDueDate.length,
        )
      : 0

    return {
      total: totalCount,
      progress: progressPct,
      elapsed: elapsedPct,
      lag: Math.max(0, elapsedPct - progressPct),
      doneCount: doneItems.length,
      overdueCount: assigned.filter((i) => !i.done && i.dueDate && new Date(i.dueDate).getTime() < now).length,
    }
    // `now` از useState می‌آید و در طول عمر کامپوننت ثابت است؛ بودنش در deps
    // چیزی را دوباره محاسبه نمی‌کند، فقط قاعده را راضی می‌کند.
  }, [assigned, now])

  const personalDone = personal.filter((i) => i.done).length

  async function toggle(id: string, done: boolean, scope: 'assigned' | 'personal') {
    const setter = scope === 'assigned' ? setAssigned : setPersonal
    setter((prev) => prev.map((i) => (i.id === id ? { ...i, done } : i)))
    const res = await fetch(`/api/checklist/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done }),
    })
    const json = await res.json()
    if (!json.success) {
      // rollback
      setter((prev) => prev.map((i) => (i.id === id ? { ...i, done: !done } : i)))
      toast.error(json.error || 'خطا در به‌روزرسانی اقدام')
    }
  }

  async function submitAssign() {
    if (!assignForm.title.trim() || !assignForm.dueDate || !assignForm.traineeMembershipId) {
      toast.error('عنوان، مهلت و کارآموز الزامی است')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/checklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: assignForm.title,
          dueDate: new Date(`${assignForm.dueDate}T12:00:00`).toISOString(),
          caseId: assignForm.caseId === NO_CASE ? undefined : assignForm.caseId,
          traineeMembershipId: assignForm.traineeMembershipId,
        }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت اقدام')
        return
      }
      toast.success('اقدام تعریف شد')
      setAssigned((prev) => [json.item, ...prev])
      setAssignOpen(false)
      setAssignForm({ title: '', dueDate: '', caseId: NO_CASE, traineeMembershipId: '' })
    } finally {
      setBusy(false)
    }
  }

  async function submitPersonal() {
    if (!personalForm.title.trim()) {
      toast.error('عنوان الزامی است')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/checklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: personalForm.title,
          dueDate: personalForm.dueDate ? new Date(`${personalForm.dueDate}T12:00:00`).toISOString() : undefined,
          caseId: personalForm.caseId === NO_CASE ? undefined : personalForm.caseId,
        }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت اقدام شخصی')
        return
      }
      toast.success('به چک‌لیست شخصی افزوده شد')
      setPersonal((prev) => [json.item, ...prev])
      setPersonalOpen(false)
      setPersonalForm({ title: '', dueDate: '', caseId: NO_CASE })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="درصد پیشرفت" value={`٪${toFa(progress)}`} hint={`${toFa(doneCount)} از ${toFa(total)} اقدام`} tone="success" />
        <StatTile label="درصد زمان سپری‌شده" value={`٪${toFa(elapsed)}`} hint="از createdAt تا dueDate — میانگین روی اقدامات دارای مهلت" />
        <StatTile label="درصد عقب‌ماندگی" value={`٪${toFa(lag)}`} tone={lag > 20 ? 'danger' : lag > 0 ? 'warning' : 'success'} hint="زمان سپری‌شده منهای پیشرفت" />
        <StatTile label="اقدامات گذشته از مهلت" value={toFa(overdueCount)} tone={overdueCount ? 'danger' : 'success'} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>پیشرفت کلی دوره</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Progress value={progress} className="h-2.5" />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>پیشرفت: ٪{toFa(progress)}</span>
            <span>زمان سپری‌شده: ٪{toFa(elapsed)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>اقدامات</CardTitle>
          {canManageTasks && (
            <Button size="sm" variant="outline" onClick={() => setAssignOpen(true)}>
              <KeenIcon icon="plus" /> اقدام جدید
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-2">
          {assigned.length === 0 ? (
            <EmptyState art="checklist" title="اقدامی تعریف نشده" description={canManageTasks ? 'با دکمه‌ی «اقدام جدید» اولین اقدام را برای یک کارآموز تعریف کنید.' : 'هنوز اقدامی برای شما تعریف نشده است.'} />
          ) : (
            assigned.map((item) => {
              const overdue = !item.done && item.dueDate && new Date(item.dueDate).getTime() < now
              return (
                <div
                  key={item.id}
                  className={`flex items-start gap-3 rounded-lg border p-3 ${
                    overdue ? 'border-destructive/30 bg-destructive/5' : 'border-border'
                  }`}
                >
                  <Checkbox
                    checked={item.done}
                    disabled={!canManageChecklist}
                    onCheckedChange={(v) => toggle(item.id, !!v, 'assigned')}
                    className="mt-0.5"
                  />
                  <div className="grow">
                    <p className={`text-sm font-medium ${item.done ? 'line-through text-muted-foreground' : ''}`}>{item.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>کارآموز: {item.membership.user.fullName}</span>
                      {item.case && (
                        <>
                          <span>·</span>
                          <span>پرونده {item.case.caseNumber}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>مهلت: {toJalali(item.dueDate)}</span>
                    </div>
                  </div>
                  {item.done ? (
                    <Badge variant="success" appearance="light" size="sm">انجام‌شده</Badge>
                  ) : overdue ? (
                    <Badge variant="destructive" appearance="light" size="sm">گذشته از مهلت</Badge>
                  ) : (
                    <Badge variant="secondary" appearance="light" size="sm">در انتظار</Badge>
                  )}
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      {/* چک‌لیست روزانه‌ی شخصی — همان ChecklistItem بدون assignedByMembershipId، در همین
          صفحه (نه صفحه‌ی جدا) طبق spec بند ۷. فقط برای کاربرانی که checklist.manage دارند
          (طبق plans.ts فعلاً فقط نقش TRAINEE) — سرپرست این کارت را نمی‌بیند. */}
      {canManageChecklist && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>چک‌لیست شخصی من</CardTitle>
            <Button size="sm" variant="outline" onClick={() => setPersonalOpen(true)}>
              <KeenIcon icon="plus" /> افزودن
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {personal.length === 0 ? (
              <EmptyState art="checklist" title="موردی ثبت نشده" description="با دکمه‌ی «افزودن» یک یادداشت روزانه به چک‌لیست شخصی خود اضافه کنید." />
            ) : (
              <>
                <p className="text-xs text-muted-foreground">{toFa(personalDone)} از {toFa(personal.length)} انجام‌شده</p>
                {personal.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 rounded-lg border border-border p-3">
                    <Checkbox
                      checked={item.done}
                      onCheckedChange={(v) => toggle(item.id, !!v, 'personal')}
                      className="mt-0.5"
                    />
                    <div className="grow">
                      <p className={`text-sm font-medium ${item.done ? 'line-through text-muted-foreground' : ''}`}>{item.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {item.case && (
                          <>
                            <span>پرونده {item.case.caseNumber}</span>
                            <span>·</span>
                          </>
                        )}
                        <span>مهلت: {item.dueDate ? toJalali(item.dueDate) : '—'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* شیت تعریف اقدام سرپرستی — فقط task.manage */}
      <Sheet open={assignOpen} onOpenChange={setAssignOpen}>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>تعریف اقدام برای کارآموز</SheetTitle>
          </SheetHeader>
          <SheetBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>کارآموز</Label>
              <Select value={assignForm.traineeMembershipId} onValueChange={(v) => setAssignForm((f) => ({ ...f, traineeMembershipId: v }))}>
                <SelectTrigger><SelectValue placeholder="انتخاب کارآموز" /></SelectTrigger>
                <SelectContent>
                  {trainees.map((t) => (
                    <SelectItem key={t.id} value={t.id}>{t.fullName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>عنوان</Label>
              <Input value={assignForm.title} onChange={(e) => setAssignForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>مهلت</Label>
              <JalaliDatePicker value={assignForm.dueDate} onChange={(v) => setAssignForm((f) => ({ ...f, dueDate: v }))} />
            </div>
            <div className="space-y-1.5">
              <Label>پرونده‌ی مرتبط (اختیاری)</Label>
              <Select value={assignForm.caseId} onValueChange={(v) => setAssignForm((f) => ({ ...f, caseId: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CASE}>— بدون پرونده —</SelectItem>
                  {cases.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.caseNumber} — {c.subject}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </SheetBody>
          <SheetFooter>
            <Button variant="outline" onClick={() => setAssignOpen(false)}>لغو</Button>
            <Button variant="primary" disabled={busy} onClick={submitAssign}>ثبت اقدام</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* شیت افزودن به چک‌لیست شخصی — فقط checklist.manage */}
      <Sheet open={personalOpen} onOpenChange={setPersonalOpen}>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>مورد جدید در چک‌لیست شخصی</SheetTitle>
          </SheetHeader>
          <SheetBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>عنوان</Label>
              <Input value={personalForm.title} onChange={(e) => setPersonalForm((f) => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>مهلت (اختیاری)</Label>
              <JalaliDatePicker value={personalForm.dueDate} onChange={(v) => setPersonalForm((f) => ({ ...f, dueDate: v }))} />
            </div>
            <div className="space-y-1.5">
              <Label>پرونده‌ی مرتبط (اختیاری)</Label>
              <Select value={personalForm.caseId} onValueChange={(v) => setPersonalForm((f) => ({ ...f, caseId: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CASE}>— بدون پرونده —</SelectItem>
                  {cases.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.caseNumber} — {c.subject}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </SheetBody>
          <SheetFooter>
            <Button variant="outline" onClick={() => setPersonalOpen(false)}>لغو</Button>
            <Button variant="primary" disabled={busy} onClick={submitPersonal}>ثبت</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
