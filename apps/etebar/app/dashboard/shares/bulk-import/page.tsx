// Source: apps/etebar/app/dashboard/personnel/bulk-import/page.tsx (همان الگوی wizard، برای ورود دسته‌ای سهام)

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Container } from '@atlas/ui'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { FileUploadZone, ColumnMappingTable, PreviewTable } from '@/components/shared/excel-import'
import { toast } from 'sonner'
import { KeenIcon } from '@atlas/ui'
import { analyzeExcelFile, type DetectedColumn, type SheetInfo } from '@atlas/excel-import'
import { Alert, AlertDescription } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'

const SHARE_FIELDS = [
  { value: 'personnelCode', label: 'کد پرسنلی', required: false },
  { value: 'nationalCode', label: 'کد ملی', required: false },
  { value: 'quantity', label: 'تعداد سهام', required: true },
]

type Step = 'upload' | 'mapping' | 'preview'

interface ImportResponse {
  successCount: number
  failureCount: number
  updated: number
  unchanged: number
  details: {
    updated: Array<{ personnelId: string; personnelName: string; previousQuantity: number; quantity: number }>
    unchanged: Array<{ personnelId: string; personnelName: string; quantity: number }>
    errors: Array<{ row: number; message: string; data?: any }>
  }
}

export default function SharesBulkImportPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('upload')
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
  const [applyDividend, setApplyDividend] = useState(false)
  const [result, setResult] = useState<ImportResponse | null>(null)

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
    setAnalysisResult(null)
    setMappings({})
    setSheets([])
    setSelectedSheetIndex(0)
    setResult(null)
    setStep('upload')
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

      if (result.sheets && result.sheets.length > 1) {
        toast.success(`فایل تحلیل شد: ${result.sheets.length} شیت یافت شد`)
      } else {
        toast.success(`فایل تحلیل شد: ${result.totalRows} ردیف داده`)
      }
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
    const mappedFields = Object.values(mappings).filter((v) => v && v !== '__SKIP__')

    if (!mappedFields.includes('quantity')) {
      toast.error('ستون «تعداد سهام» باید نگاشت شود')
      return
    }
    if (!mappedFields.includes('nationalCode') && !mappedFields.includes('personnelCode')) {
      toast.error('حداقل یکی از ستون‌های «کد ملی» یا «کد پرسنلی» باید نگاشت شود')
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
      formData.append('applyDividend', String(applyDividend))

      if (sheets.length > 1) {
        formData.append('sheetIndex', String(selectedSheetIndex))
        formData.append('sheetName', sheets[selectedSheetIndex].name)
      }

      const res = await fetch('/api/shares/bulk-import', { method: 'POST', body: formData })
      const data = await res.json()

      if (!res.ok) throw new Error(data.error || 'خطا در وارد کردن داده‌ها')

      setResult(data)
      toast.success(
        `${data.updated} سهامدار به‌روز شد${data.failureCount > 0 ? ` (${data.failureCount} خطا)` : ''}`,
      )
    } catch (error: any) {
      toast.error(error.message || 'خطا در وارد کردن داده‌ها')
    } finally {
      setImporting(false)
    }
  }

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>ورود دسته‌ای سهامداران</ToolbarTitle>
        </ToolbarHeading>
        <ToolbarActions>
          <Button variant="outline" onClick={() => router.back()}>
            <KeenIcon icon="arrow-right" />
            بازگشت
          </Button>
        </ToolbarActions>
      </Toolbar>

      <div className="grid gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${step === 'upload' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>1</div>
                <span className="font-medium">انتخاب فایل</span>
              </div>
              <div className="flex-1 h-px bg-border mx-4" />
              <div className="flex items-center gap-4">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${step === 'mapping' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>2</div>
                <span className="font-medium">نگاشت ستون‌ها</span>
              </div>
              <div className="flex-1 h-px bg-border mx-4" />
              <div className="flex items-center gap-4">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full ${step === 'preview' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>3</div>
                <span className="font-medium">پیش‌نمایش و ورود</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {step === 'upload' && (
          <Card>
            <CardHeader>
              <CardTitle>انتخاب فایل اکسل</CardTitle>
            </CardHeader>
            <CardContent>
              <Alert className="mb-4">
                <AlertDescription>
                  فایل باید ستون «کد ملی» یا «کد پرسنلی» (برای تطبیق با پرسنل موجود در سامانه) و ستون «تعداد سهام» داشته باشد.
                  سهام هر پرسنل با مقدار موجود در اکسل جایگزین می‌شود (نه جمع زده می‌شود). پرسنل جدید از این مسیر ایجاد نمی‌شود.
                </AlertDescription>
              </Alert>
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
                  fields={SHARE_FIELDS}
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
                      — سهام پرسنل‌های تطبیق‌یافته با مقدار اکسل جایگزین می‌شود.
                    </AlertDescription>
                  </Alert>

                  <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-dashed border-input p-3.5">
                    <Checkbox
                      id="apply-dividend"
                      checked={applyDividend}
                      onCheckedChange={(checked) => setApplyDividend(checked as boolean)}
                      className="mt-0.5"
                    />
                    <Label htmlFor="apply-dividend" className="cursor-pointer font-normal">
                      <span className="block font-medium text-foreground">دو برابرسازی هم‌زمان (سود سهام تا امروز)</span>
                      <span className="block text-xs text-muted-foreground mt-1">
                        این افراد سهامدار قدیمی تعاونی هستند — با فعال‌کردن این گزینه، عدد ستون «تعداد سهام»
                        به‌عنوان موجودی اولیه ثبت می‌شود و هم‌زمان دو برابر می‌شود (مثل بقیه‌ی سهامداران که سود
                        سهامشان تا امروز اعمال شده). عدد نهایی (تعداد × ۲) باید صحیح باشد — ردیف‌هایی که این‌طور
                        نباشند (مثلاً کسری غیر از نیم) رد می‌شوند و باید دستی وارد شوند.
                      </span>
                    </Label>
                  </div>

                  <PreviewTable
                    columns={analysisResult.columns}
                    sampleRows={analysisResult.sampleRows}
                    mappings={mappings}
                    fields={SHARE_FIELDS}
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
                      {result.updated} سهامدار به‌روز شد، {result.unchanged} بدون تغییر، {result.failureCount} خطا
                    </AlertDescription>
                  </Alert>

                  {result.details.errors.length > 0 && (
                    <div className="border border-destructive/30 rounded-lg overflow-hidden">
                      <table className="w-full text-sm">
                        <thead className="bg-destructive/5">
                          <tr>
                            <th className="text-start p-2">ردیف</th>
                            <th className="text-start p-2">خطا</th>
                          </tr>
                        </thead>
                        <tbody>
                          {result.details.errors.map((e, idx) => (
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
                    <Button variant="outline" onClick={() => router.push('/dashboard/shares')}>
                      بازگشت به لیست سهامداران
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
