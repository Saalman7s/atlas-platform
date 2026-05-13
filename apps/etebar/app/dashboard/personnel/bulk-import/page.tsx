// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/members/import-members/page.tsx

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Container } from '@/components/common/container'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileUploadZone, ColumnMappingTable, PreviewTable } from './components'
import { toast } from 'sonner'
import { KeenIcon } from '@/components/ui/keenicons'
import { analyzeExcelFile, type DetectedColumn } from '@atlas/excel-import'
import { Alert, AlertDescription } from '@/components/ui/alert'

const PERSONNEL_FIELDS = [
  { value: 'personnelCode', label: 'کد پرسنلی', required: false },
  { value: 'nationalCode', label: 'کد ملی', required: false },
  { value: 'firstName', label: 'نام', required: true },
  { value: 'lastName', label: 'نام خانوادگی', required: true },
  { value: 'fatherName', label: 'نام پدر', required: false },
  { value: 'mobile', label: 'موبایل', required: false },
  { value: 'phone', label: 'تلفن', required: false },
  { value: 'email', label: 'ایمیل', required: false },
  { value: 'position', label: 'سمت', required: false },
  { value: 'employmentType', label: 'نوع استخدام', required: false },
  { value: 'permanentType', label: 'نوع رسمی/قراردادی', required: false },
  { value: 'workCity', label: 'شهر محل کار', required: false },
  { value: 'bankName', label: 'نام بانک', required: false },
  { value: 'bankAccount', label: 'شماره حساب', required: false },
  { value: 'shebaNumber', label: 'شماره شبا', required: false },
  { value: 'cardNumber', label: 'شماره کارت', required: false },
]

type Step = 'upload' | 'mapping' | 'preview'

export default function PersonnelBulkImportPage() {
  const router = useRouter()
  const { data: session } = useSession()
  const [step, setStep] = useState<Step>('upload')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [importing, setImporting] = useState(false)
  
  const [analysisResult, setAnalysisResult] = useState<{
    columns: DetectedColumn[]
    sampleRows: any[][]
    totalRows: number
    dataStartRow: number
  } | null>(null)
  
  const [mappings, setMappings] = useState<Record<number, string>>({})

  const handleFileSelect = (file: File) => {
    setSelectedFile(file)
    setAnalysisResult(null)
    setMappings({})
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
      setAnalysisResult(result)
      setStep('mapping')
      toast.success(`فایل تحلیل شد: ${result.totalRows} ردیف داده`)
    } catch (error: any) {
      toast.error(error.message || 'خطا در تحلیل فایل')
    } finally {
      setAnalyzing(false)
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

      const headers: HeadersInit = {}
      if (session?.user?.organizationId) {
        headers['x-organization-id'] = session.user.organizationId
      }

      const res = await fetch('/api/personnel/bulk-import', {
        method: 'POST',
        headers,
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'خطا در وارد کردن داده‌ها')
      }

      toast.success(
        `${data.successCount} پرسنل با موفقیت وارد شد${
          data.failureCount > 0 ? ` (${data.failureCount} خطا)` : ''
        }`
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
                <span className="font-medium">پیش‌نمایش و تأیید</span>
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
            <CardContent className="space-y-4">
              <FileUploadZone
                onFileSelect={handleFileSelect}
                selectedFile={selectedFile}
              />
              
              <Alert>
                <KeenIcon icon="information-2" className="text-info" />
                <AlertDescription>
                  فایل اکسل باید شامل ستون‌های نام، نام خانوادگی و سایر اطلاعات پرسنل باشد.
                  اولین ردیف باید عناوین ستون‌ها باشد.
                </AlertDescription>
              </Alert>

              <div className="flex justify-end">
                <Button
                  onClick={handleAnalyze}
                  disabled={!selectedFile || analyzing}
                >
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
            </CardContent>
          </Card>
        )}

        {/* Step 2: Mapping */}
        {step === 'mapping' && analysisResult && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>نگاشت ستون‌های اکسل به فیلدهای دیتابیس</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert>
                  <KeenIcon icon="information-2" className="text-info" />
                  <AlertDescription>
                    فیلدهای نام و نام خانوادگی الزامی هستند. سایر فیلدها اختیاری می‌باشند.
                  </AlertDescription>
                </Alert>

                <ColumnMappingTable
                  columns={analysisResult.columns}
                  mappings={mappings}
                  onMappingChange={handleMappingChange}
                  dbFields={PERSONNEL_FIELDS}
                />

                <div className="flex justify-between">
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
          <>
            <Card>
              <CardHeader>
                <CardTitle>پیش‌نمایش داده‌ها</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                  <KeenIcon icon="information-2" className="text-2xl text-info" />
                  <div>
                    <p className="font-medium">
                      تعداد کل ردیف‌ها: {analysisResult.totalRows}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      نمونه 5 ردیف اول نمایش داده می‌شود
                    </p>
                  </div>
                </div>

                <PreviewTable
                  headers={analysisResult.columns.map((c) => c.excelHeader)}
                  rows={analysisResult.sampleRows}
                />

                <div className="flex justify-between">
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
                        تأیید و وارد کردن
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </Container>
  )
}
