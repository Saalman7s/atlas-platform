// Source: apps/etebar/app/dashboard/personnel/bulk-import/page.tsx (همان الگوی wizard)

'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { FileUploadZone, ColumnMappingTable, PreviewTable } from '@/components/shared/excel-import'
import { toast } from 'sonner'
import { KeenIcon } from '@atlas/ui'
import { analyzeExcelFile, type DetectedColumn, type SheetInfo } from '@atlas/excel-import'
import { Alert, AlertDescription } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { getJalaliYear, getJalaliMonth } from '@atlas/persian-date'

const INVOICE_FIELDS = [
  { value: 'personnelCode', label: 'کد پرسنلی', required: true },
  { value: 'invoiceNumber', label: 'شماره فاکتور', required: true },
  { value: 'invoiceDate', label: 'تاریخ صدور فاکتور (شمسی)', required: true },
  { value: 'totalAmount', label: 'مبلغ کل فاکتور', required: true },
  { value: 'downPayment', label: 'پیش‌پرداخت', required: false },
  { value: 'remainingAmount', label: 'مانده حساب', required: true },
  { value: 'installmentCount', label: 'تعداد اقساط', required: true },
  { value: 'description', label: 'توضیحات', required: false },
]

const PERSIAN_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']

function generatePeriodOptions() {
  const now = new Date()
  const jYear = getJalaliYear(now)
  const jMonth = getJalaliMonth(now)
  const options: Array<{ value: string; label: string }> = []
  for (let i = 0; i < 7; i++) {
    let month = jMonth - i
    let year = jYear
    if (month <= 0) { month += 12; year -= 1 }
    options.push({ value: `${year}-${String(month).padStart(2, '0')}`, label: `${PERSIAN_MONTHS[month - 1]} ${year}` })
  }
  return options
}

interface SupplierItem {
  id: string
  name: string
  code: string
}

type Step = 'setup' | 'upload' | 'mapping' | 'preview'

interface ImportResponse {
  data: {
    rowCount: number
    successCount: number
    failureCount: number
    errors: Array<{ row: number; message: string; data?: any }>
  }
}

export default function SupplierImportPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('setup')

  const [suppliers, setSuppliers] = useState<SupplierItem[]>([])
  const [loadingSuppliers, setLoadingSuppliers] = useState(true)
  const [supplierId, setSupplierId] = useState('')
  const periodOptions = generatePeriodOptions()
  const [period, setPeriod] = useState(periodOptions[0]?.value ?? '')

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [importing, setImporting] = useState(false)

  const [sheets, setSheets] = useState<SheetInfo[]>([])
  const [selectedSheetIndex, setSelectedSheetIndex] = useState<number>(0)

  const [analysisResult, setAnalysisResult] = useState<{
    columns: DetectedColumn[]
    sampleRows: any[][]
    totalRows: number
    dataStartRow: number
  } | null>(null)

  const [mappings, setMappings] = useState<Record<number, string>>({})
  const [result, setResult] = useState<ImportResponse | null>(null)

  useEffect(() => {
    fetch('/api/suppliers?limit=200&isActive=true')
      .then((r) => r.json())
      .then((d) => setSuppliers(d?.data?.items ?? []))
      .catch(() => setSuppliers([]))
      .finally(() => setLoadingSuppliers(false))
  }, [])

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
    setAnalysisResult(null)
    setMappings({})
    setSheets([])
    setSelectedSheetIndex(0)
    setResult(null)
  }

  const handleAnalyze = async () => {
    if (!selectedFile) {
      toast.error('لطفاً ابتدا فایل را انتخاب کنید')
      return
    }
    setAnalyzing(true)
    try {
      const result = await analyzeExcelFile(selectedFile)
      setSheets(result.sheets || [])
      const firstSheet = result.sheets?.[0] || result
      setAnalysisResult({
        columns: firstSheet.columns,
        sampleRows: firstSheet.sampleRows,
        totalRows: firstSheet.totalRows,
        dataStartRow: firstSheet.dataStartRow,
      })
      setStep('mapping')
      toast.success(`فایل تحلیل شد: ${result.totalRows ?? firstSheet.totalRows} ردیف داده`)
    } catch (error: any) {
      toast.error(error.message || 'خطا در تحلیل فایل')
    } finally {
      setAnalyzing(false)
    }
  }

  const handleSheetChange = (sheetIndex: number) => {
    setSelectedSheetIndex(sheetIndex)
    const sheet = sheets[sheetIndex]
    if (sheet) {
      setAnalysisResult({
        columns: sheet.columns,
        sampleRows: sheet.sampleRows,
        totalRows: sheet.totalRows,
        dataStartRow: sheet.dataStartRow,
      })
      setMappings({})
    }
  }

  const handleMappingChange = (columnIndex: number, dbField: string) => {
    setMappings((prev) => ({ ...prev, [columnIndex]: dbField }))
  }

  const handlePreview = () => {
    const requiredFields = INVOICE_FIELDS.filter((f) => f.required).map((f) => f.value)
    const mappedFields = Object.values(mappings).filter((v) => v && v !== '__SKIP__')
    const missingRequired = requiredFields.filter((f) => !mappedFields.includes(f))
    if (missingRequired.length > 0) {
      toast.error(`فیلدهای ضروری نگاشت نشده‌اند: ${missingRequired.join(', ')}`)
      return
    }
    setStep('preview')
  }

  const handleImport = async () => {
    if (!selectedFile || !analysisResult) return
    setImporting(true)
    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('mappings', JSON.stringify(mappings))
      formData.append('startRow', String(analysisResult.dataStartRow))
      formData.append('supplierId', supplierId)
      formData.append('period', period)
      if (sheets.length > 1) {
        formData.append('sheetIndex', String(selectedSheetIndex))
        formData.append('sheetName', sheets[selectedSheetIndex].name)
      }

      const res = await fetch('/api/supplier-import', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'خطا در وارد کردن داده‌ها')

      setResult(data)
      toast.success(`${data.data.successCount} فاکتور ثبت شد${data.data.failureCount > 0 ? ` (${data.data.failureCount} خطا)` : ''}`)
    } catch (error: any) {
      toast.error(error.message || 'خطا در وارد کردن داده‌ها')
    } finally {
      setImporting(false)
    }
  }

  const selectedSupplier = suppliers.find((s) => s.id === supplierId)

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>ورود دسته‌ای فاکتور تأمین‌کننده</ToolbarTitle>
        </ToolbarHeading>
        <ToolbarActions>
          <Button variant="outline" onClick={() => router.back()}>
            <KeenIcon icon="arrow-right" />
            بازگشت
          </Button>
        </ToolbarActions>
      </Toolbar>

      <div className="grid gap-6">
        {step === 'setup' && (
          <Card>
            <CardHeader>
              <CardTitle>انتخاب تأمین‌کننده و دوره</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertDescription>
                  فایل اکسل دریافتی از فروشگاه معمولاً ۱۳ ستون دارد (طبق قرارداد تسهیل‌گری) — فقط ستون‌های
                  مربوط به کد پرسنلی و فاکتور لازم است نگاشت شود؛ بقیه را رد کنید.
                </AlertDescription>
              </Alert>
              <div className="space-y-1.5">
                <Label>تأمین‌کننده</Label>
                <Select value={supplierId} onValueChange={setSupplierId} disabled={loadingSuppliers}>
                  <SelectTrigger>
                    <SelectValue placeholder={loadingSuppliers ? 'در حال بارگذاری...' : 'انتخاب تأمین‌کننده'} />
                  </SelectTrigger>
                  <SelectContent>
                    {suppliers.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>دوره (ماه شمسی)</Label>
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger>
                    <SelectValue placeholder="انتخاب دوره" />
                  </SelectTrigger>
                  <SelectContent>
                    {periodOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={() => setStep('upload')}
                  disabled={!supplierId || !period}
                >
                  <KeenIcon icon="arrow-left" />
                  ادامه
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step !== 'setup' && (
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <KeenIcon icon="shop" />
                <span>تأمین‌کننده: <strong className="text-foreground">{selectedSupplier?.name}</strong></span>
                <span className="mx-2">•</span>
                <KeenIcon icon="calendar" />
                <span>دوره: <strong className="text-foreground">{periodOptions.find((o) => o.value === period)?.label}</strong></span>
                <Button variant="ghost" size="sm" className="ms-auto" onClick={() => setStep('setup')}>ویرایش</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 'upload' && (
          <Card>
            <CardHeader>
              <CardTitle>انتخاب فایل اکسل</CardTitle>
            </CardHeader>
            <CardContent>
              <FileUploadZone onFileSelect={handleFileSelect} selectedFile={selectedFile} />
              {selectedFile && (
                <div className="mt-6 flex justify-end">
                  <Button onClick={handleAnalyze} disabled={analyzing}>
                    {analyzing ? (
                      <>
                        <KeenIcon icon="loading" className="animate-spin" />
                        در حال تحلیل...
                      </>
                    ) : (
                      <>
                        <KeenIcon icon="arrow-left" />
                        تحلیل فایل
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {step === 'mapping' && analysisResult && (
          <>
            {sheets.length > 1 && (
              <Card>
                <CardHeader>
                  <CardTitle>انتخاب شیت</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <Label>شیت:</Label>
                    <Select value={String(selectedSheetIndex)} onValueChange={(v) => handleSheetChange(parseInt(v, 10))}>
                      <SelectTrigger className="w-64">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {sheets.map((sheet, idx) => (
                          <SelectItem key={idx} value={String(idx)}>
                            {sheet.name} ({sheet.totalRows} ردیف)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>نگاشت ستون‌ها</CardTitle>
              </CardHeader>
              <CardContent>
                <ColumnMappingTable
                  columns={analysisResult.columns}
                  fields={INVOICE_FIELDS}
                  mappings={mappings}
                  onMappingChange={handleMappingChange}
                />
                <div className="mt-6 flex justify-between">
                  <Button variant="outline" onClick={() => setStep('upload')}>
                    <KeenIcon icon="arrow-right" />
                    بازگشت
                  </Button>
                  <Button onClick={handlePreview}>
                    <KeenIcon icon="arrow-left" />
                    پیش‌نمایش
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {step === 'preview' && analysisResult && (
          <Card>
            <CardHeader>
              <CardTitle>پیش‌نمایش داده‌ها</CardTitle>
            </CardHeader>
            <CardContent>
              {!result ? (
                <>
                  <Alert className="mb-4">
                    <AlertDescription>
                      {analysisResult.totalRows} ردیف داده بررسی خواهد شد
                      {sheets.length > 1 && ` از شیت "${sheets[selectedSheetIndex].name}"`}
                      — برای هر ردیف یک قسط جدید برای پرسنل تطبیق‌یافته با کد پرسنلی ساخته می‌شود.
                    </AlertDescription>
                  </Alert>
                  <PreviewTable
                    columns={analysisResult.columns}
                    sampleRows={analysisResult.sampleRows}
                    mappings={mappings}
                    fields={INVOICE_FIELDS}
                  />
                  <div className="mt-6 flex justify-between">
                    <Button variant="outline" onClick={() => setStep('mapping')}>
                      <KeenIcon icon="arrow-right" />
                      بازگشت
                    </Button>
                    <Button onClick={handleImport} disabled={importing}>
                      {importing ? (
                        <>
                          <KeenIcon icon="loading" className="animate-spin" />
                          در حال وارد کردن...
                        </>
                      ) : (
                        <>
                          <KeenIcon icon="check" />
                          وارد کردن داده‌ها
                        </>
                      )}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <Alert>
                    <AlertDescription>
                      {result.data.successCount} فاکتور با موفقیت ثبت شد، {result.data.failureCount} خطا
                    </AlertDescription>
                  </Alert>

                  {result.data.errors.length > 0 && (
                    <div className="border border-destructive/30 rounded-lg overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-destructive/5">
                          <tr>
                            <th className="text-start p-2">ردیف</th>
                            <th className="text-start p-2">خطا</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.data.errors.map((e, idx) => (
                            <tr key={idx} className="border-t border-border">
                              <td className="p-2">{e.row}</td>
                              <td className="p-2 text-destructive">{e.message}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <Button variant="outline" onClick={() => router.push('/dashboard/suppliers')}>
                      بازگشت به لیست تأمین‌کنندگان
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelectedFile(null)
                        setAnalysisResult(null)
                        setMappings({})
                        setResult(null)
                        setStep('upload')
                      }}
                    >
                      ورود فایل دیگر
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </Container>
  )
}
