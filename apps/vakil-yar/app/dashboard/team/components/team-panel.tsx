'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
  Button, Input, Label,
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter,
  EmptyState, KeenIcon, Stagger, StaggerItem,
} from '@atlas/ui'

type TraineeRow = { membershipId: string; fullName: string; mobile: string }

export function TeamPanel({ initialTrainees }: { initialTrainees: TraineeRow[] }) {
  const [trainees, setTrainees] = useState(initialTrainees)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ fullName: '', mobile: '', password: '' })

  async function submit() {
    if (form.fullName.trim().length < 2 || !/^09\d{9}$/.test(form.mobile) || form.password.length < 6) {
      toast.error('اطلاعات را کامل و معتبر وارد کنید')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/team/trainees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت کارآموز')
        return
      }
      toast.success('کارآموز ثبت شد')
      setTrainees((prev) => [{ membershipId: json.membership.id, fullName: form.fullName, mobile: form.mobile }, ...prev])
      setOpen(false)
      setForm({ fullName: '', mobile: '', password: '' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="primary" size="sm" onClick={() => setOpen(true)}>افزودن کارآموز</Button>
      </div>

      {trainees.length === 0 ? (
        <EmptyState art="staff" title="کارآموزی ثبت نشده" description="با دکمه‌ی «افزودن کارآموز» اولین عضو تیم را اضافه کنید." />
      ) : (
        <Stagger className="space-y-2">
          {trainees.map((t) => (
            <StaggerItem key={t.membershipId}>
              <Card className="kt-card-interactive">
                <CardHeader className="flex flex-row items-center gap-2 py-3">
                  <KeenIcon icon="user" className="text-base" />
                  <CardTitle className="text-sm">{t.fullName}</CardTitle>
                  <span className="text-xs text-muted-foreground ms-auto" dir="ltr">{t.mobile}</span>
                </CardHeader>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left">
          <SheetHeader><SheetTitle>افزودن کارآموز</SheetTitle></SheetHeader>
          <SheetBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>نام و نام خانوادگی</Label>
              <Input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>موبایل</Label>
              <Input value={form.mobile} onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))} dir="ltr" placeholder="09xxxxxxxxx" />
            </div>
            <div className="space-y-1.5">
              <Label>رمز عبور اولیه</Label>
              <Input type="password" value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} dir="ltr" />
            </div>
          </SheetBody>
          <SheetFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>لغو</Button>
            <Button variant="primary" disabled={busy} onClick={submit}>ثبت</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
