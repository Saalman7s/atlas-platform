// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/page.tsx

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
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
import { Alert, AlertDescription, AlertIcon } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { RadioGroup, RadioGroupItem } from '@atlas/ui'
import { employmentTypeLabels } from '@/lib/constants/personnel'

const PERSONNEL_FIELDS = [
  { value: 'personnelCode', label: 'کد پرسنلی', required: false },
  { value: 'nationalCode', label: 'کد ملی', required: false },
  { value: 'serialNumber', label: 'شماره مسلسل', required: false },
  { value: 'membershipNumber', label: 'شماره عضویت', required: false },
  { value: 'idBookletNumber', label: 'شماره شناسنامه (ش‌ش)', required: false },
  { value: 'firstName', label: 'نام', required: true },
  { value: 'lastName', label: 'نام خانوادگی', required: true },
  { value: 'fatherName', label: 'نام پدر', required: false },
  { value: 'birthDate', label: 'تاریخ تولد (شمسی، مثل 1359/09/18)', required: false },
  { value: 'mobile', label: 'موبایل', required: false },
  { value: 'phone', label: 'تلفن', required: false },
  { value: 'email', label: 'ایمیل', required: false },
  { value: 'position', label: 'سمت', required: false },
  { value: 'employmentType', label: 'نوع استخدام', required: false },
  { value: 'permanentType', label: 'نوع رسمی/قراردادی', required: false },
  { value: 'employmentStatus', label: 'وضعیت استخدام', required: false },
  { value: 'workCity', label: 'شهر محل کار', required: false },
  { value: 'bankName', label: 'نام بانک', required: false },
  { value: 'bankAccount', label: 'شماره حساب', required: false },
  { value: 'shebaNumber', label: 'شماره شبا', required: false },
  { value: 'cardNumber', label: 'شماره کارت', required: false },
]

type Step = 'upload' | 'mapping' | 'preview'
type ImportMode = 'CREATE' | 'UPDATE' | 'UPSERT'

export default function PersonnelBulkImportPage() {
  const router = useRouter()
  const { data: session } = useSession()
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
  const [importMode, setImportMode] = useState<ImportMode>('CREATE')
  const [overwriteExisting, setOverwriteExisting] = useState(false)
  const [defaultEmploymentType, setDefaultEmploymentType] = useState<string>('')

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
    setAnalysisResult(null)
    setMappings({})
    setSheets([])
    setSelectedSheetIndex(0)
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
      
      // نمایش اولین شیت به صورت پیش‌فرض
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
      // پاک کردن mappings قبلی
      setMappings({})
    }
  }

  const handleMappingChange = (columnIndex: number, dbField: string) => {
    setMappings((prev) => ({
      ...prev,
      [columnIndex]: dbField,
    }))
  }

  const handlePreview = () => {
    const requiredFields = PERSONNEL_FIELDS.filter((f) => f.required).map(
      (f) => f.value
    )
    const mappedFields = Object.values(mappings).filter(v => v && v !== '__SKIP__')
    const missingRequired = requiredFields.filter(
      (f) => !mappedFields.includes(f)
    )

    if (missingRequired.length > 0) {
      toast.error(
        `فیلدهای ضروری نگاشت نشده‌اند: ${missingRequired.join(', ')}`
      )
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
      formData.append('importMode', importMode)
      formData.append('overwriteExisting', String(overwriteExisting))
      if (defaultEmploymentType) {
        formData.append('defaultEmploymentType', defaultEmploymentType)
      }
      
      // اگر چند شیت داریم، شیت انتخاب شده را ارسال می‌کنیم
      if (sheets.length > 1) {
        formData.append('sheetIndex', String(selectedSheetIndex))
        formData.append('sheetName', sheets[selectedSheetIndex].name)
      }


      const res = await fetch('/api/personnel/bulk-import', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'خطا در وارد کردن داده‌ها')
      }

      const message = importMode === 'CREATE' 
        ? `${data.created || data.successCount} پرسنل با موفقیت ایجاد شد`
        : importMode === 'UPDATE'
        ? `${data.updated || data.successCount} پرسنل با موفقیت آپدیت شد`
        : `${data.created} ایجاد، ${data.updated} آپدیت شد`
      
      toast.success(
        `${message}${data.failureCount > 0 ? ` (${data.failureCount} خطا)` : ''}`
      )
      
      // redirect به صفحه جزئیات import log
      if (data.importLogId) {
        router.push(`/dashboard/import-logs/${data.importLogId}`)
      } else {
        router.push('/dashboard/personnel')
      }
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
          <ToolbarTitle>ورود دسته‌ای پرسنل</ToolbarTitle>
        </ToolbarHeading>
        <ToolbarActions>
          <Button variant="outline" onClick={() => router.back()}>
            <KeenIcon icon="arrow-right" />
            بازگشت
          </Button>
        </ToolbarActions>
      </Toolbar>

      <div className="grid gap-6">
        {/* Progress Steps */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full ${
                    step === 'upload'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  1
                </div>
                <span className="font-medium">انتخاب فایل</span>
              </div>
              <div className="flex-1 h-px bg-border mx-4" />
              <div className="flex items-center gap-4">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full ${
                    step === 'mapping'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  2
                </div>
                <span className="font-medium">نگاشت ستون‌ها</span>
              </div>
              <div className="flex-1 h-px bg-border mx-4" />
              <div className="flex items-center gap-4">
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full ${
                    step === 'preview'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  3
                </div>
                <span className="font-medium">پیش‌نمایش و ورود</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step 1: Upload */}
        {step === 'upload' && (
          <Card>
            <CardHeader>
              <CardTitle>انتخاب فایل اکسل</CardTitle>
            </CardHeader>
            <CardContent>
              <FileUploadZone
                onFileSelect={handleFileSelect}
                selectedFile={selectedFile}
              />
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

        {/* Step 2: Mapping */}
        {step === 'mapping' && analysisResult && (
          <>
            {/* Sheet Selector */}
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

            {/* Import Mode */}
            <Card>
              <CardHeader>
                <CardTitle>حالت ورود داده</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup value={importMode} onValueChange={(v) => setImportMode(v as ImportMode)}>
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <RadioGroupItem value="CREATE" id="mode-create" />
                    <Label htmlFor="mode-create" className="cursor-pointer">
                      ایجاد (CREATE) — فقط رکوردهای جدید ایجاد شوند
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 space-x-reverse mt-3">
                    <RadioGroupItem value="UPDATE" id="mode-update" />
                    <Label htmlFor="mode-update" className="cursor-pointer">
                      آپدیت (UPDATE) — فقط رکوردهای موجود آپدیت شوند (با کد ملی، کد پرسنلی یا نام و نام‌خانوادگی)
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 space-x-reverse mt-3">
                    <RadioGroupItem value="UPSERT" id="mode-upsert" />
                    <Label htmlFor="mode-upsert" className="cursor-pointer">
                      ایجاد یا آپدیت (UPSERT) — اگر رکورد وجود داشت آپدیت، وگرنه ایجاد شود
                    </Label>
                  </div>
                </RadioGroup>

                {(importMode === 'UPDATE' || importMode === 'UPSERT') && (
                  <div className="mt-4 flex items-center space-x-2 space-x-reverse">
                    <Checkbox
                      id="overwrite"
                      checked={overwriteExisting}
                      onCheckedChange={(checked) => setOverwriteExisting(checked as boolean)}
                    />
                    <Label htmlFor="overwrite" className="cursor-pointer">
                      جایگزینی اجباری (فیلدهای پر شده را هم آپدیت کن)
                    </Label>
                  </div>
                )}

                <Alert className="mt-4">
                  <AlertDescription>
                    {importMode === 'CREATE' && 'رکوردهای جدید با اطلاعات اکسل ایجاد می‌شوند. اگر کد ملی یا کد پرسنلی تکراری باشد، خطا می‌دهد.'}
                    {importMode === 'UPDATE' && 'رکورد موجود ابتدا با کد ملی یا کد پرسنلی، و در صورت نبود این‌ها با تطبیق نام و نام‌خانوادگی پیدا می‌شود و فقط فیلدهای خالی پر می‌شوند (مگر اینکه جایگزینی اجباری فعال باشد).'}
                    {importMode === 'UPSERT' && 'رکورد موجود ابتدا با کد ملی یا کد پرسنلی، و در صورت نبود این‌ها با تطبیق نام و نام‌خانوادگی پیدا می‌شود؛ اگر پیدا شد آپدیت، وگرنه رکورد جدید ایجاد می‌شود.'}
                  </AlertDescription>
                </Alert>

                <Alert className="mt-4" variant="info">
                  <AlertIcon><KeenIcon icon="information-2" className="text-base" /></AlertIcon>
                  <AlertDescription>
                    نام، نام خانوادگی، نام پدر، سمت، شهر محل کار، نام بانک و شماره مسلسل به‌صورت خودکار
                    نرمال‌سازی می‌شوند (حروف و ارقام عربی به فارسی تبدیل می‌شود) — پیش از تطبیق نام برای
                    جلوگیری از رکورد تکراری، بهتر است از تب «ابزارها» در تنظیمات سامانه، دکمه‌ی «اصلاح
                    حروف عربی همه‌ی پرسنل» را یک‌بار روی داده‌های موجود اجرا کنید.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* Default Employment Type */}
            <Card className="mb-4">
              <CardHeader>
                <CardTitle>نوع استخدام پیش‌فرض</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label>نوع استخدام برای همه پرسنل</Label>
                  <Select value={defaultEmploymentType} onValueChange={setDefaultEmploymentType}>
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب کنید (اختیاری)" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(employmentTypeLabels).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    اگر در فایل اکسل ستون نوع استخدام ندارید، می‌توانید یک مقدار پیش‌فرض برای همه انتخاب کنید
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>نگاشت ستون‌ها</CardTitle>
              </CardHeader>
              <CardContent>
                <ColumnMappingTable
                  columns={analysisResult.columns}
                  fields={PERSONNEL_FIELDS}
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

        {/* Step 3: Preview */}
        {step === 'preview' && analysisResult && (
          <Card>
            <CardHeader>
              <CardTitle>پیش‌نمایش داده‌ها</CardTitle>
            </CardHeader>
            <CardContent>
              <Alert className="mb-4">
                <AlertDescription>
                  {analysisResult.totalRows} ردیف داده وارد خواهد شد
                  {sheets.length > 1 && ` از شیت "${sheets[selectedSheetIndex].name}"`}
                  {importMode === 'UPDATE' && ' (فقط رکوردهای موجود آپدیت می‌شوند)'}
                  {importMode === 'UPSERT' && ' (ایجاد یا آپدیت)'}
                </AlertDescription>
              </Alert>
              <PreviewTable
                columns={analysisResult.columns}
                sampleRows={analysisResult.sampleRows}
                mappings={mappings}
                fields={PERSONNEL_FIELDS}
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
            </CardContent>
          </Card>
        )}
      </div>
    </Container>
  )
}
