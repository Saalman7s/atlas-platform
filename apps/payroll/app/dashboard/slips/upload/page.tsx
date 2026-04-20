'use client'
// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/components/product-form-sheet.tsx

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Upload } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Button, Card, CardContent, CardHeader, CardTitle, CardToolbar,
  Label, Input,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Alert, AlertTitle,
} from '@atlas/ui'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarBreadcrumbs, ToolbarActions } from '@/components/common/toolbar'

const MONTHS = [
  { value: '1', label: 'فروردین' }, { value: '2', label: 'اردیبهشت' },
  { value: '3', label: 'خرداد' },  { value: '4', label: 'تیر' },
  { value: '5', label: 'مرداد' },  { value: '6', label: 'شهریور' },
  { value: '7', label: 'مهر' },    { value: '8', label: 'آبان' },
  { value: '9', label: 'آذر' },    { value: '10', label: 'دی' },
  { value: '11', label: 'بهمن' },  { value: '12', label: 'اسفند' },
]

export default function UploadPayslipPage() {
  const router = useRouter()
  const [contractId, setContractId] = useState('')
  const [personnelId, setPersonnelId] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const { data: contractsData } = useQuery({
    queryKey: ['payroll-contracts-select'],
    queryFn: () => fetch('/api/payroll-contracts').then(r => r.json()),
  })

  const { data: personnelData } = useQuery({
    queryKey: ['payroll-personnel-select', contractId],
    queryFn: () => fetch(`/api/payroll-personnel?contractId=${contractId}&limit=200`).then(r => r.json()),
    enabled: !!contractId,
  })

  const contracts = contractsData?.data || []
  const personnel = personnelData?.data || []

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file || !personnelId || !month || !year) {
      setError('همه فیلدها الزامی هستند')
      return
    }
    setLoading(true)
    setError('')
    const fd = new FormData()
    fd.append('file', file)
    fd.append('personnelId', personnelId)
    fd.append('month', month)
    fd.append('year', year)
    const res = await fetch('/api/payslips', { method: 'POST', body: fd })
    const data = await res.json()
    if (res.ok) {
      toast.success('فیش با موفقیت آپلود شد')
      router.push('/dashboard/slips')
    } else {
      setError(data.error || 'خطا در آپلود')
      setLoading(false)
    }
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarBreadcrumbs />
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle className="text-base font-semibold">آپلود فیش حقوقی تکی</CardTitle>
              <CardToolbar>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/dashboard/slips">بازگشت</Link>
                </Button>
              </CardToolbar>
            </CardHeader>
            <CardContent className="p-7.5">
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">

                {/* پیمان */}
                <div className="flex flex-col gap-2.5">
                  <Label className="text-xs leading-3">پیمان <span className="text-destructive">*</span></Label>
                  <Select value={contractId} onValueChange={(v) => { setContractId(v); setPersonnelId('') }}>
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب پیمان..." />
                    </SelectTrigger>
                    <SelectContent>
                      {contracts.map((c: any) => (
                        <SelectItem key={c.id} value={c.id}>{c.name} — {c.city}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* پرسنل */}
                <div className="flex flex-col gap-2.5">
                  <Label className="text-xs leading-3">پرسنل <span className="text-destructive">*</span></Label>
                  <Select value={personnelId} onValueChange={setPersonnelId} disabled={!contractId}>
                    <SelectTrigger>
                      <SelectValue placeholder={contractId ? 'انتخاب پرسنل...' : 'ابتدا پیمان را انتخاب کنید'} />
                    </SelectTrigger>
                    <SelectContent>
                      {personnel.map((p: any) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.firstName} {p.lastName} ({p.nationalCode})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* ماه و سال */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-2.5">
                    <Label className="text-xs leading-3">ماه <span className="text-destructive">*</span></Label>
                    <Select value={month} onValueChange={setMonth}>
                      <SelectTrigger>
                        <SelectValue placeholder="ماه..." />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTHS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <Label className="text-xs leading-3">سال <span className="text-destructive">*</span></Label>
                    <Input
                      type="number"
                      placeholder="مثال: ۱۴۰۳"
                      value={year}
                      onChange={e => setYear(e.target.value)}
                      min="1400" max="1420"
                      dir="ltr"
                    />
                  </div>
                </div>

                {/* فایل */}
                <div className="flex flex-col gap-2.5">
                  <Label className="text-xs leading-3">فایل فیش (PDF یا تصویر) <span className="text-destructive">*</span></Label>
                  <Input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={e => setFile(e.target.files?.[0] ?? null)}
                    className="cursor-pointer"
                  />
                  {file && <p className="text-xs text-muted-foreground">فایل انتخاب شده: {file.name} ({(file.size / 1024).toFixed(0)} KB)</p>}
                </div>

                {/* خطا */}
                {error && (
                  <Alert variant="destructive">
                    <AlertTitle>{error}</AlertTitle>
                  </Alert>
                )}

                {/* دکمه‌ها */}
                <div className="flex gap-2.5 justify-end pt-2.5 border-t border-border mt-2.5">
                  <Button type="button" variant="outline" size="sm" asChild>
                    <Link href="/dashboard/slips">انصراف</Link>
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={loading}>
                    {loading ? (
                      <span className="flex items-center gap-2">در حال آپلود...</span>
                    ) : (
                      <span className="flex items-center gap-2"><Upload className="size-4" />آپلود فیش</span>
                    )}
                  </Button>
                </div>

              </form>
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  )
}
