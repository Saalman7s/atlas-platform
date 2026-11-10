// Source: apps/etebar/app/dashboard/suppliers/import/page.tsx:1-30 — wizard adapted for Waybill import
// (analyzeExcelFile, DetectedColumn, SheetInfo from @atlas/excel-import; WAYBILL_FIELDS field-map;
// jalaliToIso/toGregorian from @atlas/persian-date; notFound gate on FEATURES.excelImport)
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { notFound } from 'next/navigation'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Alert, AlertDescription, FeatureNotEnabledNotice } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { toast } from 'sonner'
import { analyzeExcelFile, type DetectedColumn, type SheetInfo } from '@atlas/excel-import'
import { FileUploadZone } from './_components/file-upload-zone'
import { ColumnMappingTable } from './_components/column-mapping-table'
import { PreviewTable } from './_components/preview-table'

/** ستون‌های هدف بارنامه (کارت ۱۵، پیوست ۱ بند ۲-۱) */
const WAYBILL_FIELDS = [
  { value: 'referenceNumber', label: 'شماره‌ی مرجع', required: true },
  { value: 'destCity', label: 'شهر مقصد', required: true },
  { value: 'senderName', label: 'فرستنده', required: true },
  { value: 'senderPhone', label: 'تلفن فرستنده', required: false },
  { value: 'receiverName', label: 'گیرنده', required: true },
  { value: 'receiverPhone', label: 'تلفن گیرنده', required: true },
  { value: 'cargoDescription', label: 'شرح بار', required: true },
  { value: 'pieces', label: 'تعداد', required: true },
  { value: 'amount', label: 'مبلغ (ریال)', required: true },
  { value: 'freightMode', label: 'نوع کرایه', required: true },
  { value: 'issuedAt', label: 'تاریخ (شمسی)', required: true },
]

interface BranchItem {
  id: string
  name: string
  numberPrefix: string
  city: { name: string }
}

type Step = 'setup' | 'upload' | 'mapping' | 'preview'

interface ImportResponse {
  data: {
    rowCount: number
    successCount: number
    failureCount: number
    errors: Array<{ row: number; message: string }>
  }
}

export default function WaybillImportPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('setup')

  // card 19: banner shown when feature flag is on (env BARNAME_FEATURES includes excelImport)
  const [featureBannerVisible, setFeatureBannerVisible] = useState(false)

  const [branches, setBranches] = useState<BranchItem[]>([])
  const [loadingBranches, setLoadingBranches] = useState(true)
  const [originBranchId, setOriginBranchId] = useState('')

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
    // بررسی فلگ از سمت کلاینت — API هم 404 می‌دهد اگر خاموش باشد (card 19: banner if on)
    fetch('/api/import', { method: 'HEAD' }).then((r) => {
      if (r.status === 404) {
        router.replace('/dashboard')
      } else {
        setFeatureBannerVisible(true)
      }
    })
    fetch('/api/admin/branches?limit=200')
      .then((r) => r.json())
      .then((d) => setBranches(d?.data?.items ?? []))
      .catch(() => setBranches([]))
      .finally(() => setLoadingBranches(false))
  }, [router])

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
      const res = await analyzeExcelFile(selectedFile)
      setSheets(res.sheets || [])
      const firstSheet = res.sheets?.[0] || res
      setAnalysisResult({
        columns: firstSheet.columns,
        sampleRows: firstSheet.sampleRows,
        totalRows: firstSheet.totalRows,
        dataStartRow: firstSheet.dataStartRow,
      })
      setStep('mapping')
      toast.success(`فایل تحلیل شد: ${firstSheet.totalRows} ردیف داده`)
    } catch (err: any) {
      toast.error(err.message || 'خطا در تحلیل فایل')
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
    const requiredFields = WAYBILL_FIELDS.filter((f) => f.required).map((f) => f.value)
    const mappedFields = Object.values(mappings).filter((v) => v && v !== '__SKIP__')
    const missingRequired = requiredFields.filter((f) => !mappedFields.includes(f))
    if (missingRequired.length > 0) {
      const labels = missingRequired.map((f) => WAYBILL_FIELDS.find((wf) => wf.value === f)?.label ?? f)
      toast.error(`فیلدهای ضروری نگاشت نشده‌اند: ${labels.join('، ')}`)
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
      formData.append('originBranchId', originBranchId)
      if (sheets.length > 1) {
        formData.append('sheetIndex', String(selectedSheetIndex))
        formData.append('sheetName', sheets[selectedSheetIndex].name)
      }

      const res = await fetch('/api/import', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'خطا در وارد کردن داده‌ها')

      setResult(data)
      toast.success(
        `${data.data.successCount} بارنامه ثبت شد${data.data.failureCount > 0 ? ` (${data.data.failureCount} خطا)` : ''}`,
      )
    } catch (err: any) {
      toast.error(err.message || 'خطا در وارد کردن داده‌ها')
    } finally {
      setImporting(false)
    }
  }

  const selectedBranch = branches.find((b) => b.id === originBranchId)

  return (
    <Container>
      {/* پیوست ۱، بند ۲-۱: امکان ساخته‌شده ولی برای این تنانت فعال نشده — card 19 */}
      {featureBannerVisible && (
        // متن prop است و در اپ می‌ماند — کارت ۲۹ (قانون ۱۳؛ دوقلوی سروری‌اش در
        // `dashboard/dispatch/page.tsx` همین متن را می‌دهد).
        <FeatureNotEnabledNotice className="mt-4 mb-2">
          این امکان در پلن شما ساخته شده ولی برای شما فعال نشده است؛ فعال‌سازی بعدی بی‌هزینه است (پیوست ۱، بند ۲-۱).
        </FeatureNotEnabledNotice>
      )}
      <Toolbar>
        <ToolbarHeading>
          <ToolbarTitle>ورود دسته‌ای بارنامه از اکسل</ToolbarTitle>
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
              <CardTitle>انتخاب شعبه‌ی مبدأ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertDescription>
                  بارنامه‌های وارد‌شده به‌نام این شعبه صادر می‌شوند. شماره‌ی بارنامه از پیشوند شعبه
                  تخصیص می‌یابد.
                </AlertDescription>
              </Alert>
              <div className="space-y-1.5">
                <Label>شعبه‌ی مبدأ</Label>
                <Select
                  value={originBranchId}
                  onValueChange={setOriginBranchId}
                  disabled={loadingBranches}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={loadingBranches ? 'در حال بارگذاری...' : 'انتخاب شعبه'}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name} — {b.city?.name} ({b.numberPrefix})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end">
                <Button onClick={() => setStep('upload')} disabled={!originBranchId}>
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
                <KeenIcon icon="building" />
                <span>
                  شعبه‌ی مبدأ:{' '}
                  <strong className="text-foreground">{selectedBranch?.name}</strong>
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="ms-auto"
                  onClick={() => setStep('setup')}
                >
                  ویرایش
                </Button>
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
                    <Select
                      value={String(selectedSheetIndex)}
                      onValueChange={(v) => handleSheetChange(parseInt(v, 10))}
                    >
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
                  fields={WAYBILL_FIELDS}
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
                      {analysisResult.totalRows} ردیف بررسی خواهد شد
                      {sheets.length > 1 &&
                        ` از شیت «${sheets[selectedSheetIndex].name}»`}
                      — به ازای هر ردیف یک بارنامه‌ی جدید صادر می‌شود.
                    </AlertDescription>
                  </Alert>
                  <PreviewTable
                    columns={analysisResult.columns}
                    sampleRows={analysisResult.sampleRows}
                    mappings={mappings}
                    fields={WAYBILL_FIELDS}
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
                          وارد کردن بارنامه‌ها
                        </>
                      )}
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <Alert>
                    <AlertDescription>
                      {result.data.successCount} بارنامه با موفقیت ثبت شد،{' '}
                      {result.data.failureCount} خطا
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
                    <Button variant="outline" onClick={() => router.push('/dashboard/waybills')}>
                      رفتن به دفتر مرکزی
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
