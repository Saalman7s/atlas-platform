'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Card, CardContent, CardHeader, CardTitle, Badge, Button, Checkbox, Input, Label, KeenIcon,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter, SheetTrigger,
  EmptyState,
} from '@atlas/ui'

type CapabilityOption = { key: string; label: string }

type StaffRow = {
  membershipId: string
  fullName: string
  mobile: string
  active: boolean
  capabilities: string[]
}

/** چک‌باکس‌های قابلیت — از فهرست موتور دسترسی (allCapabilities) ساخته می‌شود، نه فهرست دستی */
function CapabilityChecklist({
  allCapabilities,
  selected,
  onToggle,
}: {
  allCapabilities: CapabilityOption[]
  selected: string[]
  onToggle: (key: string) => void
}) {
  return (
    <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-border p-3">
      {allCapabilities.map((c) => (
        <label key={c.key} className="flex items-center gap-2 text-sm">
          <Checkbox checked={selected.includes(c.key)} onCheckedChange={() => onToggle(c.key)} />
          {c.label}
        </label>
      ))}
    </div>
  )
}

export function StaffPanel({
  allCapabilities,
  initialStaff,
}: {
  allCapabilities: CapabilityOption[]
  initialStaff: StaffRow[]
}) {
  const [staff, setStaff] = useState(initialStaff)
  const labelOf = (key: string) => allCapabilities.find((c) => c.key === key)?.label ?? key

  // ── ساخت کارمند جدید ────────────────────────────────────────────────────
  const [createOpen, setCreateOpen] = useState(false)
  const [createBusy, setCreateBusy] = useState(false)
  const [form, setForm] = useState({ fullName: '', mobile: '', password: '' })
  const [createCaps, setCreateCaps] = useState<string[]>([])

  const toggleCreateCap = (key: string) =>
    setCreateCaps((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))

  async function submitCreate() {
    if (form.fullName.trim().length < 2 || !/^09\d{9}$/.test(form.mobile) || form.password.length < 6) {
      toast.error('اطلاعات را کامل و معتبر وارد کنید')
      return
    }
    setCreateBusy(true)
    try {
      const res = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, capabilities: createCaps }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت کارمند')
        return
      }
      toast.success('کارمند ثبت شد')
      setStaff((prev) => [
        { membershipId: json.membership.id, fullName: form.fullName, mobile: form.mobile, active: true, capabilities: json.capabilities },
        ...prev,
      ])
      setCreateOpen(false)
      setForm({ fullName: '', mobile: '', password: '' })
      setCreateCaps([])
    } finally {
      setCreateBusy(false)
    }
  }

  // ── ویرایش دسترسی‌های کارمند موجود ──────────────────────────────────────
  const [editTarget, setEditTarget] = useState<StaffRow | null>(null)
  const [editCaps, setEditCaps] = useState<string[]>([])
  const [editBusy, setEditBusy] = useState(false)

  function openEdit(row: StaffRow) {
    setEditTarget(row)
    setEditCaps(row.capabilities)
  }

  const toggleEditCap = (key: string) =>
    setEditCaps((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))

  async function submitEdit() {
    if (!editTarget) return
    setEditBusy(true)
    try {
      const res = await fetch(`/api/staff/${editTarget.membershipId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ capabilities: editCaps }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در به‌روزرسانی دسترسی‌ها')
        return
      }
      toast.success('دسترسی‌ها به‌روزرسانی شد')
      setStaff((prev) =>
        prev.map((s) => (s.membershipId === editTarget.membershipId ? { ...s, capabilities: json.capabilities } : s)),
      )
      setEditTarget(null)
    } finally {
      setEditBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle>کارکنان دفتر</CardTitle>
          <Sheet open={createOpen} onOpenChange={setCreateOpen}>
            <SheetTrigger asChild>
              <Button size="sm" variant="outline"><KeenIcon icon="plus" /> کارمند جدید</Button>
            </SheetTrigger>
            <SheetContent className="w-full sm:max-w-lg">
              <SheetHeader><SheetTitle>تعریف کارمند و دسترسی‌ها</SheetTitle></SheetHeader>
              <SheetBody className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>نام و نام خانوادگی</Label>
                    <Input
                      placeholder="مثلاً زهرا کاظمی"
                      value={form.fullName}
                      onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>موبایل</Label>
                    <Input
                      placeholder="09xxxxxxxxx"
                      dir="ltr"
                      value={form.mobile}
                      onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>رمز عبور اولیه</Label>
                    <Input
                      type="password"
                      dir="ltr"
                      value={form.password}
                      onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium">دسترسی‌های این کارمند</p>
                  <CapabilityChecklist allCapabilities={allCapabilities} selected={createCaps} onToggle={toggleCreateCap} />
                </div>
              </SheetBody>
              <SheetFooter>
                <Button variant="outline" onClick={() => setCreateOpen(false)}>لغو</Button>
                <Button disabled={createBusy} onClick={submitCreate}>ثبت کارمند</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </CardHeader>
        <CardContent className="kt-scroll-x">
          {staff.length === 0 ? (
            <EmptyState art="staff" title="کارمندی ثبت نشده" description="با دکمه‌ی «کارمند جدید» اولین منشی یا کارمند دفتر را اضافه کنید." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>نام</TableHead>
                  <TableHead>موبایل</TableHead>
                  <TableHead>دسترسی‌ها</TableHead>
                  <TableHead>وضعیت</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff.map((s) => (
                  <TableRow key={s.membershipId}>
                    <TableCell className="text-sm font-medium">{s.fullName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground" dir="ltr">{s.mobile}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {s.capabilities.length === 0 ? (
                          <span className="text-xs text-muted-foreground">بدون دسترسی</span>
                        ) : (
                          s.capabilities.map((key) => (
                            <Badge key={key} variant="secondary" appearance="light" size="sm">{labelOf(key)}</Badge>
                          ))
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={s.active ? 'success' : 'secondary'} appearance="light" size="sm">
                        {s.active ? 'فعال' : 'غیرفعال'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button size="sm" variant="outline" onClick={() => openEdit(s)}>ویرایش دسترسی‌ها</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Sheet open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <SheetContent className="w-full sm:max-w-lg">
          <SheetHeader><SheetTitle>دسترسی‌های {editTarget?.fullName}</SheetTitle></SheetHeader>
          <SheetBody className="space-y-2">
            <p className="text-sm font-medium">دسترسی‌های این کارمند</p>
            <CapabilityChecklist allCapabilities={allCapabilities} selected={editCaps} onToggle={toggleEditCap} />
          </SheetBody>
          <SheetFooter>
            <Button variant="outline" onClick={() => setEditTarget(null)}>لغو</Button>
            <Button disabled={editBusy} onClick={submitEdit}>ذخیره</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
