'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  Button, Input, Textarea, Label,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetBody, SheetFooter,
  KeenIcon,
} from '@atlas/ui'
import type { Case, CaseStatus, CaseType } from '@/lib/db'
import { caseStatusLabels, caseTypeLabels } from '@/lib/case/labels'

const CASE_TYPES = Object.keys(caseTypeLabels) as CaseType[]

export function CaseEditPanel({ record }: { record: Case }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({
    subject: record.subject,
    court: record.court ?? '',
    branch: record.branch ?? '',
    caseType: record.caseType,
    opposingParty: record.opposingParty ?? '',
    status: record.status,
    archiveNumber: record.archiveNumber ?? '',
    internalNumber: record.internalNumber ?? '',
    roleInCase: record.roleInCase ?? '',
    representationMode: record.representationMode ?? '',
    judicialComplex: record.judicialComplex ?? '',
    city: record.city ?? '',
    entryYear: record.entryYear ? String(record.entryYear) : '',
    closureYear: record.closureYear ? String(record.closureYear) : '',
    result: record.result ?? '',
  })

  async function submit() {
    if (!form.subject.trim()) {
      toast.error('موضوع پرونده الزامی است')
      return
    }
    setBusy(true)
    try {
      const res = await fetch(`/api/cases/${record.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: form.subject,
          court: form.court || undefined,
          branch: form.branch || undefined,
          caseType: form.caseType,
          opposingParty: form.opposingParty || undefined,
          status: form.status,
          archiveNumber: form.archiveNumber || undefined,
          internalNumber: form.internalNumber || undefined,
          roleInCase: form.roleInCase || undefined,
          representationMode: form.representationMode || undefined,
          judicialComplex: form.judicialComplex || undefined,
          city: form.city || undefined,
          entryYear: form.entryYear ? Number(form.entryYear) : undefined,
          closureYear: form.closureYear ? Number(form.closureYear) : undefined,
          result: form.result || undefined,
        }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ویرایش پرونده')
        return
      }
      toast.success('پرونده ویرایش شد')
      setOpen(false)
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <KeenIcon icon="pencil" className="text-sm" /> ویرایش پرونده
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left">
          <SheetHeader>
            <SheetTitle>ویرایش {record.caseNumber}</SheetTitle>
          </SheetHeader>
          <SheetBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>موضوع</Label>
              <Textarea rows={2} value={form.subject} onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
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
              <div className="space-y-1.5">
                <Label>وضعیت</Label>
                <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as CaseStatus }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(caseStatusLabels).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
                <Input value={form.roleInCase} onChange={(e) => setForm((f) => ({ ...f, roleInCase: e.target.value }))} />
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
            <Button variant="outline" onClick={() => setOpen(false)}>لغو</Button>
            <Button variant="primary" disabled={busy} onClick={submit}>ذخیره</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
