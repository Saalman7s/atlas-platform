'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
  Button, Badge, Input, Textarea, Label,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter,
  EmptyState, KeenIcon,
} from '@atlas/ui'
import { getJalaliYear } from '@atlas/persian-date'
import type { Case, CaseType, Client, Membership, User } from '@/lib/db'
import { caseStatusBadgeVariant, caseStatusLabels, caseTypeLabels } from '@/lib/case/labels'

type CaseRow = Case & {
  client: Pick<Client, 'id' | 'fullName'> | null
  ownerMembership: Membership & { user: Pick<User, 'fullName'> }
  assignedMembership: (Membership & { user: Pick<User, 'fullName'> }) | null
  _count: { courtSessions: number }
}

type TraineeOption = { id: string; fullName: string }
type ClientOption = { id: string; fullName: string; mobile: string | null }

const CASE_TYPES = Object.keys(caseTypeLabels) as CaseType[]
const NEW_CLIENT = 'NEW'
const NO_CLIENT = 'NONE'

const EMPTY_FORM = {
  caseNumber: '',
  subject: '',
  caseType: 'CIVIL' as CaseType,
  court: '',
  branch: '',
  opposingParty: '',
  // موکل — inline: یا یکی از موکلین موجود انتخاب می‌شود یا NEW_CLIENT برای ساخت موکل تازه
  clientChoice: NO_CLIENT,
  clientName: '',
  clientMobile: '',
  // فیلدهای تکمیلی S1-H
  archiveNumber: '',
  internalNumber: '',
  roleInCase: '',
  representationMode: '',
  judicialComplex: '',
  city: '',
  entryYear: String(getJalaliYear()),
  closureYear: '',
  result: '',
}

export function CaseListPanel({
  initialCases,
  canCreate,
  canAssign,
  trainees,
  clients,
}: {
  initialCases: CaseRow[]
  canCreate: boolean
  canAssign: boolean
  trainees: TraineeOption[]
  clients: ClientOption[]
}) {
  const [cases, setCases] = useState(initialCases)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [judicialComplexFilter, setJudicialComplexFilter] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [entryYearFilter, setEntryYearFilter] = useState('')
  const [resultFilter, setResultFilter] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const [form, setForm] = useState(EMPTY_FORM)

  async function refresh(overrides: Partial<{
    search: string; status: string; judicialComplex: string; city: string; entryYear: string; result: string
  }> = {}) {
    const state = {
      search, status: statusFilter, judicialComplex: judicialComplexFilter,
      city: cityFilter, entryYear: entryYearFilter, result: resultFilter, ...overrides,
    }
    const params = new URLSearchParams()
    if (state.search) params.set('search', state.search)
    if (state.status !== 'ALL') params.set('status', state.status)
    if (state.judicialComplex) params.set('judicialComplex', state.judicialComplex)
    if (state.city) params.set('city', state.city)
    if (state.entryYear) params.set('entryYear', state.entryYear)
    if (state.result) params.set('result', state.result)
    const res = await fetch(`/api/cases?${params.toString()}`)
    const json = await res.json()
    if (json.success) setCases(json.cases)
  }

  async function submitCreate() {
    if (!form.caseNumber.trim() || !form.subject.trim()) {
      toast.error('شماره پرونده و موضوع الزامی است')
      return
    }
    setBusy(true)
    try {
      const body: Record<string, unknown> = {
        caseNumber: form.caseNumber,
        subject: form.subject,
        caseType: form.caseType,
        court: form.court || undefined,
        branch: form.branch || undefined,
        opposingParty: form.opposingParty || undefined,
        archiveNumber: form.archiveNumber || undefined,
        internalNumber: form.internalNumber || undefined,
        roleInCase: form.roleInCase || undefined,
        representationMode: form.representationMode || undefined,
        judicialComplex: form.judicialComplex || undefined,
        city: form.city || undefined,
        entryYear: form.entryYear ? Number(form.entryYear) : undefined,
        closureYear: form.closureYear ? Number(form.closureYear) : undefined,
        result: form.result || undefined,
      }
      if (form.clientChoice === NEW_CLIENT) {
        body.clientName = form.clientName || undefined
        body.clientMobile = form.clientMobile || undefined
      } else if (form.clientChoice !== NO_CLIENT) {
        body.clientId = form.clientChoice
      }

      const res = await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت پرونده')
        return
      }
      toast.success('پرونده ثبت شد')
      setCreateOpen(false)
      setForm(EMPTY_FORM)
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  async function assign(caseId: string, membershipId: string) {
    const res = await fetch(`/api/cases/${caseId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignedMembershipId: membershipId === 'NONE' ? null : membershipId }),
    })
    const json = await res.json()
    if (!json.success) {
      toast.error(json.error || 'خطا در تخصیص پرونده')
      return
    }
    toast.success('پرونده تخصیص داده شد')
    await refresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">جست‌وجو</Label>
          <Input
            placeholder="شماره پرونده یا موضوع"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && refresh()}
            className="w-44"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">وضعیت</Label>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); refresh({ status: v }) }}>
            <SelectTrigger className="w-40"><SelectValue placeholder="وضعیت" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">همه‌ی وضعیت‌ها</SelectItem>
              {Object.entries(caseStatusLabels).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">مجتمع قضایی</Label>
          <Input
            value={judicialComplexFilter}
            onChange={(e) => setJudicialComplexFilter(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && refresh()}
            className="w-32"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">شهر</Label>
          <Input
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && refresh()}
            className="w-28"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">سال ورود</Label>
          <Input
            value={entryYearFilter}
            onChange={(e) => setEntryYearFilter(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && refresh()}
            className="w-24"
            dir="ltr"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">نتیجه</Label>
          <Input
            value={resultFilter}
            onChange={(e) => setResultFilter(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && refresh()}
            className="w-28"
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => refresh()}>
          <KeenIcon icon="magnifier" className="text-base" />
          اعمال فیلتر
        </Button>
        {canCreate && (
          <Button variant="primary" size="sm" className="ms-auto" onClick={() => setCreateOpen(true)}>
            افزودن پرونده
          </Button>
        )}
      </div>

      {cases.length === 0 ? (
        <EmptyState title="پرونده‌ای ثبت نشده" description="با دکمه‌ی «افزودن پرونده» اولین پرونده را بسازید." />
      ) : (
        <div className="space-y-3">
          {cases.map((c) => (
            <Card key={c.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>
                  <Link href={`/dashboard/cases/${c.id}`} className="hover:text-primary">
                    {c.caseNumber} — {c.subject}
                  </Link>
                </CardTitle>
                <Badge variant={caseStatusBadgeVariant[c.status]}>{caseStatusLabels[c.status]}</Badge>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{caseTypeLabels[c.caseType]}</Badge>
                  {c.client && <Badge variant="outline">موکل: {c.client.fullName}</Badge>}
                  {c.judicialComplex && <Badge variant="outline">مجتمع: {c.judicialComplex}</Badge>}
                  {c.city && <Badge variant="outline">شهر: {c.city}</Badge>}
                  {c.entryYear != null && <Badge variant="outline">سال ورود: {c.entryYear}</Badge>}
                  {c.result && <Badge variant="outline">نتیجه: {c.result}</Badge>}
                  <Badge variant="outline">{c._count.courtSessions} جلسه</Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  مالک: {c.ownerMembership.user.fullName}
                  {c.assignedMembership && <> · تخصیص به: {c.assignedMembership.user.fullName}</>}
                </div>
                {canAssign && (
                  <div className="flex items-center gap-2 pt-1">
                    <Label className="text-xs shrink-0">تخصیص به کارآموز:</Label>
                    <Select
                      value={c.assignedMembershipId ?? 'NONE'}
                      onValueChange={(v) => assign(c.id, v)}
                    >
                      <SelectTrigger className="w-56 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">— بدون تخصیص —</SelectItem>
                        {trainees.map((t) => (
                          <SelectItem key={t.id} value={t.id}>{t.fullName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Sheet open={createOpen} onOpenChange={setCreateOpen}>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>پرونده‌ی جدید</SheetTitle>
          </SheetHeader>
          <SheetBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>شماره پرونده</Label>
              <Input value={form.caseNumber} onChange={(e) => setForm((f) => ({ ...f, caseNumber: e.target.value }))} dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <Label>موضوع</Label>
              <Textarea rows={2} value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>نوع دعوا</Label>
              <Select value={form.caseType} onValueChange={(v) => setForm((f) => ({ ...f, caseType: v as CaseType }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CASE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{caseTypeLabels[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>دادگاه</Label>
                <Input value={form.court} onChange={(e) => setForm((f) => ({ ...f, court: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>شعبه</Label>
                <Input value={form.branch} onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>طرف مقابل</Label>
              <Input value={form.opposingParty} onChange={(e) => setForm((f) => ({ ...f, opposingParty: e.target.value }))} />
            </div>

            {/* موکل — انتخاب inline از موکلین موجود، یا ساخت موکل تازه بدون ترک این فرم */}
            <div className="space-y-1.5">
              <Label>موکل</Label>
              <Select value={form.clientChoice} onValueChange={(v) => setForm((f) => ({ ...f, clientChoice: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CLIENT}>— بدون موکل —</SelectItem>
                  <SelectItem value={NEW_CLIENT}>+ موکل تازه</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.fullName}{c.mobile ? ` (${c.mobile})` : ''}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {form.clientChoice === NEW_CLIENT && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>نام موکل</Label>
                  <Input value={form.clientName} onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label>موبایل موکل</Label>
                  <Input value={form.clientMobile} onChange={(e) => setForm((f) => ({ ...f, clientMobile: e.target.value }))} dir="ltr" />
                </div>
              </div>
            )}

            <Label className="pt-2 text-xs font-medium text-muted-foreground">اطلاعات تکمیلی</Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>شماره بایگانی</Label>
                <Input value={form.archiveNumber} onChange={(e) => setForm((f) => ({ ...f, archiveNumber: e.target.value }))} dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label>شماره پرونده داخلی</Label>
                <Input value={form.internalNumber} onChange={(e) => setForm((f) => ({ ...f, internalNumber: e.target.value }))} dir="ltr" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>سمت در پرونده</Label>
                <Input value={form.roleInCase} onChange={(e) => setForm((f) => ({ ...f, roleInCase: e.target.value }))} placeholder="خواهان / خوانده / وکیل…" />
              </div>
              <div className="space-y-1.5">
                <Label>نحوه‌ی وکالت</Label>
                <Select value={form.representationMode || 'NONE'} onValueChange={(v) => setForm((f) => ({ ...f, representationMode: v === 'NONE' ? '' : v }))}>
                  <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">—</SelectItem>
                    <SelectItem value="مجتمعاً">مجتمعاً</SelectItem>
                    <SelectItem value="منفرداً">منفرداً</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>مجتمع قضایی</Label>
                <Input value={form.judicialComplex} onChange={(e) => setForm((f) => ({ ...f, judicialComplex: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>شهر</Label>
                <Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>سال ورود (جلالی)</Label>
                <Input value={form.entryYear} onChange={(e) => setForm((f) => ({ ...f, entryYear: e.target.value }))} dir="ltr" />
              </div>
              <div className="space-y-1.5">
                <Label>سال مختومه (جلالی)</Label>
                <Input value={form.closureYear} onChange={(e) => setForm((f) => ({ ...f, closureYear: e.target.value }))} dir="ltr" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>نتیجه</Label>
              <Input value={form.result} onChange={(e) => setForm((f) => ({ ...f, result: e.target.value }))} />
            </div>
          </SheetBody>
          <SheetFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>لغو</Button>
            <Button variant="primary" disabled={busy} onClick={submitCreate}>ثبت پرونده</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
