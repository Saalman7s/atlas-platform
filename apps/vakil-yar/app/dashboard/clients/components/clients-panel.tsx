'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
  Button, Badge, Input, Textarea, Label,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  EmptyState, KeenIcon, StatTile,
} from '@atlas/ui'
import type { Client, Gender } from '@/lib/db'
import { genderLabels } from '@/lib/case/labels'

type ClientRow = Client & { _count: { cases: number } }

type ClientFormState = {
  firstName: string
  lastName: string
  fullName: string
  gender: string
  mobile: string
  nationalCode: string
  email: string
  address: string
  note: string
}

const EMPTY_FORM: ClientFormState = {
  firstName: '', lastName: '', fullName: '', gender: 'NONE',
  mobile: '', nationalCode: '', email: '', address: '', note: '',
}

function toFormState(c: ClientRow): ClientFormState {
  return {
    firstName: c.firstName ?? '',
    lastName: c.lastName ?? '',
    fullName: c.fullName,
    gender: c.gender ?? 'NONE',
    mobile: c.mobile ?? '',
    nationalCode: c.nationalCode ?? '',
    email: c.email ?? '',
    address: c.address ?? '',
    note: c.note ?? '',
  }
}

export function ClientsPanel({ initialClients }: { initialClients: ClientRow[] }) {
  const [clients, setClients] = useState(initialClients)
  const [search, setSearch] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<ClientRow | null>(null)
  const [form, setForm] = useState<ClientFormState>(EMPTY_FORM)
  const [busy, setBusy] = useState(false)

  async function refresh(nextSearch = search) {
    const params = new URLSearchParams()
    if (nextSearch) params.set('search', nextSearch)
    const res = await fetch(`/api/clients?${params.toString()}`)
    const json = await res.json()
    if (json.success) setClients(json.clients)
  }

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setSheetOpen(true)
  }

  function openEdit(client: ClientRow) {
    setEditing(client)
    setForm(toFormState(client))
    setSheetOpen(true)
  }

  function payload() {
    return {
      // اگر firstName/lastName پر شده باشد fullName مشتق می‌شود (client-service.ts) —
      // fullName دستی فقط برای موکل حقوقی/شرکتی که تفکیک نام معنا ندارد لازم است
      fullName: form.firstName.trim() || form.lastName.trim() ? undefined : form.fullName.trim() || undefined,
      firstName: form.firstName.trim() || undefined,
      lastName: form.lastName.trim() || undefined,
      gender: form.gender === 'NONE' ? undefined : (form.gender as Gender),
      mobile: form.mobile.trim() || undefined,
      nationalCode: form.nationalCode.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
      note: form.note.trim() || undefined,
    }
  }

  async function submit() {
    if (!form.fullName.trim() && !(form.firstName.trim() && form.lastName.trim())) {
      toast.error('نام کامل یا نام و نام‌خانوادگی الزامی است')
      return
    }
    setBusy(true)
    try {
      const url = editing ? `/api/clients/${editing.id}` : '/api/clients'
      const res = await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload()),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت موکل')
        return
      }
      toast.success(editing ? 'موکل ویرایش شد' : 'موکل ثبت شد')
      setSheetOpen(false)
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  const legalCount = clients.filter((c) => !c.firstName && !c.lastName).length

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="کل موکلین" value={String(clients.length)} />
        <StatTile label="اشخاص حقوقی/بدون تفکیک نام" value={String(legalCount)} />
        <StatTile label="اشخاص حقیقی" value={String(clients.length - legalCount)} />
        <StatTile label="پرونده‌های وصل‌شده" value={String(clients.reduce((s, c) => s + c._count.cases, 0))} />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <CardTitle>فهرست موکلین</CardTitle>
          <div className="flex items-center gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && refresh()}
              placeholder="جست‌وجو در نام، موبایل، کد ملی…"
              className="h-8 w-56"
            />
            <Button size="sm" variant="outline" onClick={() => refresh()}>
              <KeenIcon icon="magnifier" className="text-base" />
            </Button>
            <Button size="sm" variant="primary" onClick={openCreate}>
              <KeenIcon icon="plus" /> موکل جدید
            </Button>
          </div>
        </CardHeader>
        <CardContent className="kt-scroll-x">
          {clients.length === 0 ? (
            <EmptyState art="clients" title="موکلی ثبت نشده" description="با دکمه‌ی «موکل جدید» اولین موکل را ثبت کنید." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>نام</TableHead>
                  <TableHead>جنسیت</TableHead>
                  <TableHead>کد ملی</TableHead>
                  <TableHead>موبایل</TableHead>
                  <TableHead>آدرس</TableHead>
                  <TableHead>پرونده</TableHead>
                  <TableHead className="text-end">ویرایش</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clients.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="text-sm font-medium">{c.fullName}</TableCell>
                    <TableCell>
                      {c.gender ? (
                        <Badge variant="secondary" appearance="light" size="sm">{genderLabels[c.gender]}</Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground" dir="ltr">{c.nationalCode || '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground" dir="ltr">{c.mobile || '—'}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{c.address || '—'}</TableCell>
                    <TableCell className="text-xs">{c._count.cases}</TableCell>
                    <TableCell className="text-end">
                      <Button size="sm" variant="outline" onClick={() => openEdit(c)}>
                        <KeenIcon icon="pencil" className="text-sm" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>{editing ? 'ویرایش موکل' : 'موکل جدید'}</SheetTitle>
          </SheetHeader>
          <SheetBody className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>نام</Label>
                <Input value={form.firstName} onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>نام‌خانوادگی</Label>
                <Input value={form.lastName} onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>یا نام کامل (برای موکل حقوقی/شرکتی)</Label>
              <Input value={form.fullName} onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>جنسیت</Label>
              <Select value={form.gender} onValueChange={(v) => setForm((f) => ({ ...f, gender: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">— نامشخص —</SelectItem>
                  <SelectItem value="MALE">مرد</SelectItem>
                  <SelectItem value="FEMALE">زن</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>موبایل</Label>
                <Input value={form.mobile} onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))} dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label>کد ملی / شناسه</Label>
                <Input value={form.nationalCode} onChange={(e) => setForm((f) => ({ ...f, nationalCode: e.target.value }))} dir="ltr" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>ایمیل</Label>
              <Input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <Label>آدرس</Label>
              <Textarea rows={2} value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>یادداشت</Label>
              <Textarea rows={2} value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} />
            </div>
          </SheetBody>
          <SheetFooter>
            <Button variant="outline" onClick={() => setSheetOpen(false)}>لغو</Button>
            <Button variant="primary" disabled={busy} onClick={submit}>{editing ? 'ذخیره' : 'ثبت موکل'}</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
