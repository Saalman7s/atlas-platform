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
import type { Case, CaseType, Client, Membership, User } from '@/lib/db'
import { caseStatusBadgeVariant, caseStatusLabels, caseTypeLabels } from '@/lib/case/labels'

type CaseRow = Case & {
  client: Pick<Client, 'id' | 'fullName'> | null
  ownerMembership: Membership & { user: Pick<User, 'fullName'> }
  assignedMembership: (Membership & { user: Pick<User, 'fullName'> }) | null
  _count: { courtSessions: number }
}

type TraineeOption = { id: string; fullName: string }

const CASE_TYPES = Object.keys(caseTypeLabels) as CaseType[]

export function CaseListPanel({
  initialCases,
  canCreate,
  canAssign,
  trainees,
}: {
  initialCases: CaseRow[]
  canCreate: boolean
  canAssign: boolean
  trainees: TraineeOption[]
}) {
  const [cases, setCases] = useState(initialCases)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [createOpen, setCreateOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const [form, setForm] = useState({
    caseNumber: '',
    subject: '',
    caseType: 'CIVIL' as CaseType,
    court: '',
    branch: '',
    opposingParty: '',
    clientName: '',
    clientMobile: '',
  })

  async function refresh(nextSearch = search, nextStatus = statusFilter) {
    const params = new URLSearchParams()
    if (nextSearch) params.set('search', nextSearch)
    if (nextStatus !== 'ALL') params.set('status', nextStatus)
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
      const res = await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت پرونده')
        return
      }
      toast.success('پرونده ثبت شد')
      setCreateOpen(false)
      setForm({ caseNumber: '', subject: '', caseType: 'CIVIL', court: '', branch: '', opposingParty: '', clientName: '', clientMobile: '' })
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
      <div className="flex flex-wrap items-center gap-2">
        <Input
          placeholder="جست‌وجو در شماره پرونده یا موضوع"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && refresh()}
          className="max-w-xs"
        />
        <Select
          value={statusFilter}
          onValueChange={(v) => {
            setStatusFilter(v)
            refresh(search, v)
          }}
        >
          <SelectTrigger className="w-48"><SelectValue placeholder="وضعیت" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">همه‌ی وضعیت‌ها</SelectItem>
            {Object.entries(caseStatusLabels).map(([key, label]) => (
              <SelectItem key={key} value={key}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" onClick={() => refresh()}>
          <KeenIcon icon="magnifier" className="text-base" />
          جست‌وجو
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
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>نام موکل (اختیاری)</Label>
                <Input value={form.clientName} onChange={(e) => setForm((f) => ({ ...f, clientName: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>موبایل موکل (اختیاری)</Label>
                <Input value={form.clientMobile} onChange={(e) => setForm((f) => ({ ...f, clientMobile: e.target.value }))} dir="ltr" />
              </div>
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
