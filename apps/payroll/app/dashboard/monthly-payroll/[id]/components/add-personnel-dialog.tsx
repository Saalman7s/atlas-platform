'use client'

import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@atlas/ui'
import { Button, Input, Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

interface Personnel {
  id: string
  firstName: string
  lastName: string
  personnelCode: string
  nationalCode: string
}

interface AddPersonnelDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  monthlyPayrollId: string
  contractId: string
  importMethod: 'excel' | 'image'
  existingPersonnelIds: string[]
  onSuccess: () => void
}

export function AddPersonnelDialog({
  open,
  onOpenChange,
  monthlyPayrollId,
  contractId,
  importMethod,
  existingPersonnelIds,
  onSuccess,
}: AddPersonnelDialogProps) {
  const [allPersonnel, setAllPersonnel] = useState<Personnel[]>([])
  const [loadingPersonnel, setLoadingPersonnel] = useState(false)
  const [saving, setSaving] = useState(false)

  const [selectedPersonnelId, setSelectedPersonnelId] = useState('')
  const [workDays, setWorkDays] = useState('')
  const [netPay, setNetPay] = useState('')
  const [totalIncome, setTotalIncome] = useState('')
  const [totalDeductions, setTotalDeductions] = useState('')

  useEffect(() => {
    if (!open || !contractId) return
    setLoadingPersonnel(true)
    fetch(`/api/payroll-personnel?contractId=${contractId}&limit=500`)
      .then((r) => r.json())
      .then((json) => {
        const list: Personnel[] = json.data || []
        setAllPersonnel(list.filter((p) => !existingPersonnelIds.includes(p.id)))
      })
      .catch(() => toast.error('خطا در دریافت لیست پرسنل'))
      .finally(() => setLoadingPersonnel(false))
  }, [open, contractId, existingPersonnelIds])

  function reset() {
    setSelectedPersonnelId('')
    setWorkDays('')
    setNetPay('')
    setTotalIncome('')
    setTotalDeductions('')
  }

  async function handleSubmit() {
    if (!selectedPersonnelId) {
      toast.error('لطفاً یک پرسنل انتخاب کنید')
      return
    }
    if (importMethod === 'excel' && !netPay) {
      toast.error('خالص پرداختی الزامی است')
      return
    }

    setSaving(true)
    try {
      const res = await fetch('/api/payroll-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthlyPayrollId,
          personnelId: selectedPersonnelId,
          workDays: workDays ? Number(workDays) : 0,
          netPay: netPay ? Number(netPay.replace(/,/g, '')) : 0,
          totalIncome: totalIncome ? Number(totalIncome.replace(/,/g, '')) : undefined,
          totalDeductions: totalDeductions ? Number(totalDeductions.replace(/,/g, '')) : 0,
        }),
      })

      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error || 'خطا در افزودن پرسنل')
        return
      }

      toast.success('پرسنل با موفقیت به این دوره اضافه شد')
      reset()
      onOpenChange(false)
      onSuccess()
    } catch {
      toast.error('خطای شبکه')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>افزودن پرسنل به این دوره</DialogTitle>
          <DialogDescription>
            پرسنلی که قبلاً در این دوره حقوقی وجود نداشته را انتخاب کنید.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>پرسنل</Label>
            {loadingPersonnel ? (
              <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>
            ) : allPersonnel.length === 0 ? (
              <p className="text-sm text-muted-foreground">همه پرسنل این پیمان در این دوره وجود دارند.</p>
            ) : (
              <Select value={selectedPersonnelId} onValueChange={setSelectedPersonnelId}>
                <SelectTrigger>
                  <SelectValue placeholder="انتخاب پرسنل..." />
                </SelectTrigger>
                <SelectContent>
                  {allPersonnel.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.firstName} {p.lastName} — {p.personnelCode} ({p.nationalCode})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {importMethod === 'excel' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>روزهای کاری</Label>
                  <Input
                    type="number"
                    min={0}
                    max={31}
                    placeholder="مثلاً ۲۶"
                    value={workDays}
                    onChange={(e) => setWorkDays(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>خالص پرداختی <span className="text-destructive">*</span></Label>
                  <Input
                    placeholder="مبلغ به ریال"
                    value={netPay}
                    onChange={(e) => setNetPay(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>کل دریافتی</Label>
                  <Input
                    placeholder="اختیاری"
                    value={totalIncome}
                    onChange={(e) => setTotalIncome(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>جمع کسورات</Label>
                  <Input
                    placeholder="اختیاری"
                    value={totalDeductions}
                    onChange={(e) => setTotalDeductions(e.target.value)}
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                سایر جزئیات فیش را می‌توانید بعداً از صفحه جزئیات هر پرسنل ویرایش کنید.
              </p>
            </>
          )}

          {importMethod === 'image' && (
            <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1">
              <p className="text-sm font-medium">نکته درباره آپلود تصویر</p>
              <p className="text-sm text-muted-foreground">
                پرسنل به این دوره اضافه می‌شود. برای بارگذاری تصویر فیش:
              </p>
              <ul className="text-sm text-muted-foreground list-disc list-inside space-y-0.5">
                <li>از «آپلود دسته‌ای تصاویر» در پنل عملیات استفاده کنید (با ZIP حاوی نام‌گذاری بر اساس کد ملی)</li>
                <li>یا از صفحه جزئیات فیش این پرسنل تصویر را تک‌به‌تک آپلود کنید</li>
              </ul>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => { reset(); onOpenChange(false) }}>
            انصراف
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={saving || !selectedPersonnelId || allPersonnel.length === 0}
          >
            {saving ? <KeenIcon icon="loading" className="size-4 animate-spin me-2" /> : null}
            افزودن
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
