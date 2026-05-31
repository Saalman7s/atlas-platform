// Source: apps/etebar/app/dashboard/personnel/bulk-import/page.tsx
// Adapted for Payroll Personnel with contractId

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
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
import { KeenIcon } from '@/components/ui/keen-icon'
import { analyzeExcelFile, type DetectedColumn, type SheetInfo } from '@atlas/excel-import'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@atlas/ui'
import { RadioGroup, RadioGroupItem } from '@atlas/ui'

const PERSONNEL_FIELDS = [
  { value: 'firstName', label: 'نام', required: true },
  { value: 'lastName', label: 'نام خانوادگی', required: true },
  { value: 'nationalCode', label: 'کد ملی', required: true },
  { value: 'mobile', label: 'موبایل', required: true },
  { value: 'personnelCode', label: 'کد پرسنلی', required: true },
  { value: 'joinDate', label: 'تاریخ استخدام', required: true },
  { value: 'leaveDate', label: 'تاریخ ترک کار', required: false },
]

type Step = 'upload' | 'mapping' | 'preview'
type ImportMode = 'CREATE' | 'UPDATE' | 'UPSERT'

interface Contract {
  id: string
  name: string
  province?: string | null
  city?: string | null
}

export default function PersonnelBulkImportPage() {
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
  const [importMode, setImportMode] = useState<ImportMode>('CREATE')
  const [overwriteExisting, setOverwriteExisting] = useState(false)
  
  // Contract selection
  const [contracts, setContracts] = useState<Contract[]>([])
  const [selectedContractId, setSelectedContractId] = useState<string>('')
  const [loadingContracts, setLoadingContracts] = useState(true)

  // Load contracts on mount
  useEffect(() => {
    const fetchContracts = async () => {
      try {
        const res = await fetch('/api/payroll-contracts')
        if (!res.ok) throw new Error('خطا در دریافت لیست پیمان‌ها')
        const data = await res.json()
        setContracts(data.contracts || [])
      } catch (error: any) {
        toast.error(error.message || 'خطا در دریافت لیست پیمان‌ها')
      } finally {
        setLoadingContracts(false)
      }
    }
    fetchContracts()
  }, [])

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
    if (!selectedContractId) {
      toast.error('لطفاً پیمان را انتخاب کنید')
      return
    }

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
    if (!selectedFile || !analysisResult || !selectedContractId) return

    setImporting(true)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('mappings', JSON.stringify(mappings))
      formData.append('startRow', String(analysisResult.dataStartRow))
      formData.append('importMode', importMode)
      formData.append('overwriteExisting', String(overwriteExisting))
      formData.append('contractId', selectedContractId)
      
      // اگر چند شیت داریم، شیت انتخاب شده را ارسال می‌کنیم
      if (sheets.length > 1) {
        formData.append('sheetIndex', String(selectedSheetIndex))
        formData.append('sheetName', sheets[selectedSheetIndex].name)
      }

      const res = await fetch('/api/payroll-personnel/bulk-import', {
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
      
      // redirect به صفحه لیست پرسنل
      router.push('/dashboard/personnel')
    } catch (error: any) {
      toast.error(error.message || 'خطا در وارد کردن داده‌ها')
    } finally {
      setImporting(false)
    }
  }

  const getContractLabel = (contract: Contract) => {
    if (contract.province) {
      return `${contract.name} - ${contract.province}${contract.city ? `، ${contract.city}` : ''}`
    }
    return contract.name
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

            {/* Contract Selection */}
            <Card>
              <CardHeader>
                <CardTitle>انتخاب پیمان</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Label>پیمان مقصد:</Label>
                  <Select
                    value={selectedContractId}
                    onValueChange={setSelectedContractId}
                    disabled={loadingContracts}
                  >
                    <SelectTrigger className="w-96">
                      <SelectValue placeholder="انتخاب پیمان" />
                    </SelectTrigger>
                    <SelectContent>
                      {contracts.map((contract) => (
                        <SelectItem key={contract.id} value={contract.id}>
                          {getContractLabel(contract)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Alert className="mt-4">
                  <AlertDescription>
                    تمام پرسنل‌های وارد شده به پیمان انتخاب شده تخصیص می‌یابند
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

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
                      ایجاد فقط (CREATE) - فقط رکوردهای جدید ایجاد شوند
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 space-x-reverse mt-3">
                    <RadioGroupItem value="UPDATE" id="mode-update" />
                    <Label htmlFor="mode-update" className="cursor-pointer">
                      آپدیت فقط (UPDATE) - فقط رکوردهای موجود آپدیت شوند
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 space-x-reverse mt-3">
                    <RadioGroupItem value="UPSERT" id="mode-upsert" />
                    <Label htmlFor="mode-upsert" className="cursor-pointer">
                      ایجاد یا آپدیت (UPSERT) - اگر وجود داشت آپدیت، وگرنه ایجاد
                    </Label>
                  </div>
                </RadioGroup>

                {(importMode === 'UPDATE' || importMode === 'UPSERT') && (
                  <div className="flex items-center space-x-2 space-x-reverse mt-4">
                    <Checkbox
                      id="overwrite"
                      checked={overwriteExisting}
                      onCheckedChange={(checked) => setOverwriteExisting(checked as boolean)}
                    />
                    <Label htmlFor="overwrite" className="cursor-pointer">
                      بازنویسی فیلدهای موجود (اگر غیرفعال باشد، فقط فیلدهای خالی پر می‌شوند)
                    </Label>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Column Mapping */}
            <Card>
              <CardHeader>
                <CardTitle>نگاشت ستون‌ها</CardTitle>
              </CardHeader>
              <CardContent>
                <ColumnMappingTable
                  columns={analysisResult.columns}
                  mappings={mappings}
                  onMappingChange={handleMappingChange}
                  fields={PERSONNEL_FIELDS}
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
                  {' '}به پیمان "{contracts.find(c => c.id === selectedContractId)?.name}"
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
