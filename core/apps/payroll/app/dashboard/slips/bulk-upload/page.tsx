'use client'

import { useState, useRef } from 'react'
import Link from 'next/link'
import { CloudUpload, Files, CheckCircle2, XCircle, AlertCircle, Loader2, X, File } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Button, Card, CardContent, CardHeader, CardTitle, CardFooter,
  Label, Input, Badge,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Alert, AlertTitle, AlertDescription,
} from '@atlas/ui'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarBreadcrumbs, ToolbarActions } from '@/components/common/toolbar'
import { cn } from '@/lib/utils'

const MONTHS = [
  { value: '1', label: 'فروردین' }, { value: '2', label: 'اردیبهشت' },
  { value: '3', label: 'خرداد' },   { value: '4', label: 'تیر' },
  { value: '5', label: 'مرداد' },   { value: '6', label: 'شهریور' },
  { value: '7', label: 'مهر' },     { value: '8', label: 'آبان' },
  { value: '9', label: 'آذر' },     { value: '10', label: 'دی' },
  { value: '11', label: 'بهمن' },   { value: '12', label: 'اسفند' },
]

interface UploadDetail {
  fileName: string
  status: 'success' | 'failed' | 'unassigned'
  personnelName?: string
  message?: string
}

interface UploadResult {
  summary: { total: number; success: number; failed: number; unassigned: number }
  details: UploadDetail[]
}

export default function BulkUploadPage() {
  const [contractId, setContractId] = useState('')
  const [month, setMonth] = useState('')
  const [year, setYear] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<UploadResult | null>(null)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const { data: contractsData } = useQuery({
    queryKey: ['payroll-contracts-select'],
    queryFn: () => fetch('/api/payroll-contracts').then(r => r.json()),
  })
  const contracts = contractsData?.data?.filter((c: any) => c.isActive) || []

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const dropped = Array.from(e.dataTransfer.files).filter(
      f => f.type === 'application/pdf' || f.type.startsWith('image/')
    )
    setFiles(prev => [...prev, ...dropped])
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(prev => [...prev, ...Array.from(e.target.files!)])
    }
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!contractId || !month || !year || !files.length) {
      setError('همه فیلدها الزامی هستند')
      return
    }
    setLoading(true)
    setError('')
    setResult(null)
    const fd = new FormData()
    fd.append('contractId', contractId)
    fd.append('month', month)
    fd.append('year', year)
    files.forEach(f => fd.append('files', f))
    const res = await fetch('/api/payslips/bulk-upload', { method: 'POST', body: fd })
    const data = await res.json()
    if (res.ok) {
      setResult(data)
      toast.success(`آپلود کامل شد — ${data.summary?.success} موفق از ${data.summary?.total}`)
      setFiles([])
    } else {
      setError(data.error || 'خطا در آپلود دسته‌ای')
    }
    setLoading(false)
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarBreadcrumbs />
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/slips">بازگشت به لیست</Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid gap-5 lg:gap-7.5 lg:grid-cols-3">

          {/* فرم — ۲ ستون */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Files className="size-5 text-primary" />
                  آپلود چندین فیش به‌صورت همزمان
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="flex flex-col gap-5">

                  {/* پیمان */}
                  <div className="flex flex-col gap-2">
                    <Label>پیمان <span className="text-destructive">*</span></Label>
                    <Select value={contractId} onValueChange={setContractId}>
                      <SelectTrigger>
                        <SelectValue placeholder="انتخاب پیمان..." />
                      </SelectTrigger>
                      <SelectContent>
                        {contracts.map((c: any) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name} — {c.city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* ماه و سال */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <Label>ماه <span className="text-destructive">*</span></Label>
                      <Select value={month} onValueChange={setMonth}>
                        <SelectTrigger>
                          <SelectValue placeholder="ماه..." />
                        </SelectTrigger>
                        <SelectContent>
                          {MONTHS.map(m => (
                            <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label>سال <span className="text-destructive">*</span></Label>
                      <Input
                        type="number" placeholder="مثال: ۱۴۰۳"
                        value={year} onChange={e => setYear(e.target.value)}
                        min="1400" max="1420" dir="ltr"
                      />
                    </div>
                  </div>

                  {/* Drag & Drop */}
                  <div className="flex flex-col gap-2">
                    <Label>فایل‌های فیش (PDF یا تصویر) <span className="text-destructive">*</span></Label>
                    <div
                      onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => fileRef.current?.click()}
                      className={cn(
                        'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
                        isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30'
                      )}
                    >
                      <CloudUpload className={cn('size-8 mx-auto mb-2', isDragging ? 'text-primary' : 'text-muted-foreground/50')} />
                      <p className="text-sm font-medium text-foreground">
                        فایل‌ها را اینجا رها کنید یا کلیک کنید
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">PDF، JPG، PNG — حداکثر ۱۰ مگابایت هر فایل</p>
                      <input ref={fileRef} type="file" multiple accept=".pdf,image/*" className="hidden" onChange={handleFileChange} />
                    </div>

                    {/* لیست فایل‌های انتخاب‌شده */}
                    {files.length > 0 && (
                      <div className="flex flex-col gap-1.5 mt-1 max-h-48 overflow-y-auto">
                        {files.map((f, i) => (
                          <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-muted/40 text-sm">
                            <File className="size-4 text-muted-foreground shrink-0" />
                            <span className="flex-1 truncate font-mono text-xs">{f.name}</span>
                            <span className="text-xs text-muted-foreground shrink-0">{(f.size / 1024).toFixed(0)} KB</span>
                            <button type="button" onClick={() => removeFile(i)} className="text-muted-foreground hover:text-destructive shrink-0">
                              <X className="size-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {error && (
                    <Alert variant="destructive">
                      <AlertTitle>{error}</AlertTitle>
                    </Alert>
                  )}

                  <div className="flex gap-3 pt-2">
                    <Button type="submit" variant="primary" disabled={loading || files.length === 0} className="flex-1">
                      {loading ? (
                        <><Loader2 className="size-4 animate-spin" />در حال آپلود {files.length} فایل...</>
                      ) : (
                        <><CloudUpload className="size-4" />آپلود {files.length > 0 ? `${files.length} فایل` : 'فایل‌ها'}</>
                      )}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* راهنما — ۱ ستون */}
          <div className="flex flex-col gap-5">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">راهنمای نام‌گذاری فایل</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-sm text-muted-foreground">
                  نام فایل باید با <strong>کد ملی</strong> یا <strong>کد پرسنلی</strong> پرسنل شروع شود:
                </p>
                <div className="flex flex-col gap-1.5">
                  {[
                    '0012345678.pdf',
                    '0012345678_فروردین.pdf',
                    'P001.jpg',
                    'P001_حقوق.png',
                  ].map(name => (
                    <code key={name} className="text-xs bg-muted px-2.5 py-1.5 rounded font-mono block" dir="ltr">
                      {name}
                    </code>
                  ))}
                </div>
                <Alert>
                  <AlertTitle className="text-xs">بخش اول نام فایل (قبل از _ یا -) باید دقیقاً کد ملی یا کد پرسنلی باشد.</AlertTitle>
                </Alert>
              </CardContent>
            </Card>

            {/* نتیجه آپلود */}
            {result && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-success" />
                    نتیجه آپلود
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-success/10 p-2">
                      <div className="text-2xl font-bold text-success">{result.summary.success}</div>
                      <div className="text-xs text-muted-foreground">موفق</div>
                    </div>
                    <div className="rounded-lg bg-destructive/10 p-2">
                      <div className="text-2xl font-bold text-destructive">{result.summary.failed}</div>
                      <div className="text-xs text-muted-foreground">ناموفق</div>
                    </div>
                    <div className="rounded-lg bg-warning/10 p-2">
                      <div className="text-2xl font-bold text-warning">{result.summary.unassigned}</div>
                      <div className="text-xs text-muted-foreground">بدون پرسنل</div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 max-h-56 overflow-y-auto">
                    {result.details.map((d, i) => (
                      <div key={i} className={cn(
                        'flex items-start gap-2 text-xs p-2 rounded-lg',
                        d.status === 'success' ? 'bg-success/5' : d.status === 'failed' ? 'bg-destructive/5' : 'bg-warning/5'
                      )}>
                        {d.status === 'success'
                          ? <CheckCircle2 className="size-3.5 text-success mt-0.5 shrink-0" />
                          : d.status === 'failed'
                          ? <XCircle className="size-3.5 text-destructive mt-0.5 shrink-0" />
                          : <AlertCircle className="size-3.5 text-warning mt-0.5 shrink-0" />
                        }
                        <div className="min-w-0">
                          <div className="font-mono truncate" dir="ltr">{d.fileName}</div>
                          {(d.personnelName || d.message) && (
                            <div className="text-muted-foreground">{d.personnelName || d.message}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href="/dashboard/slips">مشاهده لیست فیش‌ها</Link>
                  </Button>
                </CardFooter>
              </Card>
            )}
          </div>

        </div>
      </Container>
    </>
  )
}
