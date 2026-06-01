'use client'

import { use, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Container } from '@/components/common/container'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar'
import { Button } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@atlas/ui'
import { toast } from 'sonner'
import { KeenIcon } from '@/components/ui/keen-icon'
import { toJalaliDateTime } from '@atlas/persian-date'

interface ImportDetail {
  id: string
  contractId: string
  month: number
  year: number
  fileName: string
  fileSize: number
  status: string
  uploadedAt: string
  contract: {
    id: string
    name: string
  }
  uploadedBy: {
    name: string
  }
}

interface SheetData {
  name: string
  headers: string[]
  rows: any[][]
}

const AUTO_DETECT: Record<string, string> = {
  'کد ملی': 'nationalCode',
  'نام': 'firstName',
  'نام خانوادگی': 'lastName',
  'مزد مبنا': 'baseWage',
  'مزد شغل': 'jobWage',
  'سنوات': 'seniority',
  'روزکار': 'workDays',
  'اضافه کار': 'overtimeAmount',
  'حق مسکن': 'housingBenefit',
  'حق اولاد': 'childrenBenefit',
  'تعداد اولاد': 'childrenCount',
  'بن کارگری': 'workerBenefit',
  'حق تاهل': 'marriageBenefit',
  'مالیات': 'incomeTax',
  'بیمه تامین اجتماعی': 'socialInsurance',
  'بیمه': 'socialInsurance',
  'خالص پرداختی': 'netPay',
  'پرداختی': 'netPay',
  'کل دریافتی': 'totalIncome',
  'جمع کسورات': 'totalDeductions',
}

const FIELD_OPTIONS = [
  { value: 'nationalCode', label: 'کد ملی' },
  { value: 'firstName', label: 'نام' },
  { value: 'lastName', label: 'نام خانوادگی' },
  { value: 'workDays', label: 'روزکار' },
  { value: 'jobWage', label: 'مزد شغل' },
  { value: 'seniority', label: 'سنوات' },
  { value: 'baseWage', label: 'مزد مبنا' },
  { value: 'monthlySalary', label: 'مزد ماهانه' },
  { value: 'overtimeAmount', label: 'اضافه کار' },
  { value: 'workerBenefit', label: 'بن کارگری' },
  { value: 'housingBenefit', label: 'حق مسکن' },
  { value: 'childrenCount', label: 'تعداد اولاد' },
  { value: 'childrenBenefit', label: 'حق اولاد' },
  { value: 'marriageBenefit', label: 'حق تاهل' },
  { value: 'totalIncome', label: 'کل دریافتی' },
  { value: 'incomeTax', label: 'مالیات' },
  { value: 'socialInsurance', label: 'بیمه تامین اجتماعی' },
  { value: 'totalDeductions', label: 'جمع کسورات' },
  { value: 'netPay', label: 'خالص پرداختی' },
  { value: 'ignore', label: '🚫 نادیده گرفتن' },
]

const MONTHS = ['', 'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']

export default function PayrollBulkImportDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [data, setData] = useState<ImportDetail | null>(null)
  const [sheets, setSheets] = useState<SheetData[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [selectedSheets, setSelectedSheets] = useState<string[]>([])
  const [columnMapping, setColumnMapping] = useState<Record<string, Record<string, string>>>({})
  const [autoCreatePersonnel, setAutoCreatePersonnel] = useState(false)
  const [useFuzzyMatch, setUseFuzzyMatch] = useState(true)
  const [activeTab, setActiveTab] = useState('')

  useEffect(() => {
    fetchData()
  }, [id])

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/payroll-import/${id}`)
      const result = await res.json()

      if (result.success) {
        setData(result.import)
        const report = result.import.report as any
        const sheetData = report.sheets as SheetData[]
        setSheets(sheetData)

        // Auto-select first sheet
        if (sheetData.length > 0) {
          setSelectedSheets([sheetData[0].name])
          setActiveTab(sheetData[0].name)
        }

        // Initialize column mapping with auto-detect
        const initialMapping: Record<string, Record<string, string>> = {}
        sheetData.forEach((sheet) => {
          const sheetMapping: Record<string, string> = {}
          sheet.headers.forEach((header) => {
            const normalized = header.trim()
            if (AUTO_DETECT[normalized]) {
              sheetMapping[header] = AUTO_DETECT[normalized]
            }
          })
          initialMapping[sheet.name] = sheetMapping
        })
        setColumnMapping(initialMapping)
      } else {
        toast.error(result.error || 'خطا در دریافت اطلاعات')
      }
    } catch (error) {
      console.error('Fetch error:', error)
      toast.error('خطا در دریافت اطلاعات')
    } finally {
      setLoading(false)
    }
  }

  const handleSheetToggle = (sheetName: string) => {
    setSelectedSheets((prev) =>
      prev.includes(sheetName)
        ? prev.filter((s) => s !== sheetName)
        : [...prev, sheetName]
    )
  }

  const handleColumnMappingChange = (sheetName: string, header: string, value: string) => {
    setColumnMapping((prev) => ({
      ...prev,
      [sheetName]: {
        ...prev[sheetName],
        [header]: value,
      },
    }))
  }

  const handleProcess = async () => {
    if (selectedSheets.length === 0) {
      toast.error('لطفاً حداقل یک شیت را انتخاب کنید')
      return
    }

    setProcessing(true)

    try {
      const res = await fetch(`/api/payroll-import/${id}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          selectedSheets,
          columnMapping,
          autoCreatePersonnel,
          useFuzzyMatch,
        }),
      })

      const result = await res.json()

      if (result.success) {
        toast.success('پردازش با موفقیت انجام شد')
        router.push('/dashboard/monthly-payroll')
      } else {
        toast.error(result.error || 'خطا در پردازش')
      }
    } catch (error) {
      console.error('Process error:', error)
      toast.error('خطا در پردازش')
    } finally {
      setProcessing(false)
    }
  }

  if (loading) {
    return (
      <Container>
        <div className="flex items-center justify-center py-12">
          <KeenIcon icon="loading" className="animate-spin text-4xl" />
        </div>
      </Container>
    )
  }

  if (!data) {
    return (
      <Container>
        <div className="text-center py-12">
          <p className="text-muted-foreground">رکورد یافت نشد</p>
        </div>
      </Container>
    )
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تطبیق ستون‌ها - {data.fileName}</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/monthly-payroll/bulk-import')}
            >
              <KeenIcon icon="arrow-right" className="me-2" />
              بازگشت
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <Card>
            <CardHeader>
              <CardTitle>اطلاعات فایل</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">پیمان</p>
                  <p className="text-sm font-medium">{data.contract.name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">دوره</p>
                  <p className="text-sm font-medium">{MONTHS[data.month]} {data.year}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">تعداد شیت‌ها</p>
                  <p className="text-sm font-medium">{sheets.length}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">تاریخ آپلود</p>
                  <p className="text-sm font-medium">{toJalaliDateTime(data.uploadedAt)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>انتخاب شیت‌ها</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {sheets.map((sheet) => (
                  <div
                    key={sheet.name}
                    className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                    onClick={() => handleSheetToggle(sheet.name)}
                  >
                    <Checkbox
                      checked={selectedSheets.includes(sheet.name)}
                      onCheckedChange={() => handleSheetToggle(sheet.name)}
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{sheet.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {sheet.rows.length} ردیف، {sheet.headers.length} ستون
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {selectedSheets.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>تطبیق ستون‌ها</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList>
                    {selectedSheets.map((sheetName) => (
                      <TabsTrigger key={sheetName} value={sheetName}>
                        {sheetName}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {selectedSheets.map((sheetName) => {
                    const sheet = sheets.find((s) => s.name === sheetName)
                    if (!sheet) return null

                    return (
                      <TabsContent key={sheetName} value={sheetName}>
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {sheet.headers.map((header, idx) => (
                              <div key={idx} className="flex items-center gap-3">
                                <div className="flex-1">
                                  <Label className="text-xs text-muted-foreground">
                                    {header}
                                  </Label>
                                  <Select
                                    value={columnMapping[sheetName]?.[header] || ''}
                                    onValueChange={(value) =>
                                      handleColumnMappingChange(sheetName, header, value)
                                    }
                                  >
                                    <SelectTrigger>
                                      <SelectValue placeholder="انتخاب فیلد" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {FIELD_OPTIONS.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                {columnMapping[sheetName]?.[header] && (
                                  <Badge variant="secondary" className="mt-5">
                                    {FIELD_OPTIONS.find(
                                      (f) => f.value === columnMapping[sheetName][header]
                                    )?.label}
                                  </Badge>
                                )}
                              </div>
                            ))}
                          </div>

                          <div className="mt-6">
                            <p className="text-sm font-medium mb-3">پیش‌نمایش (۵ ردیف اول)</p>
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs border">
                                <thead>
                                  <tr className="bg-muted">
                                    {sheet.headers.map((h, i) => (
                                      <th key={i} className="p-2 text-start border">
                                        {h}
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {sheet.rows.slice(0, 5).map((row, i) => (
                                    <tr key={i}>
                                      {row.map((cell, j) => (
                                        <td key={j} className="p-2 border">
                                          {String(cell || '')}
                                        </td>
                                      ))}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      </TabsContent>
                    )
                  })}
                </Tabs>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>تنظیمات پردازش</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id="autoCreate"
                    checked={autoCreatePersonnel}
                    onCheckedChange={(checked) => setAutoCreatePersonnel(checked as boolean)}
                  />
                  <Label htmlFor="autoCreate" className="cursor-pointer">
                    ایجاد خودکار پرسنل جدید (اگر کد ملی یافت نشد)
                  </Label>
                </div>

                <div className="flex items-center gap-3">
                  <Checkbox
                    id="fuzzyMatch"
                    checked={useFuzzyMatch}
                    onCheckedChange={(checked) => setUseFuzzyMatch(checked as boolean)}
                  />
                  <Label htmlFor="fuzzyMatch" className="cursor-pointer">
                    استفاده از تطبیق فازی نام (برای شیت‌های بدون کد ملی)
                  </Label>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/monthly-payroll/bulk-import')}
            >
              انصراف
            </Button>
            <Button
              onClick={handleProcess}
              disabled={selectedSheets.length === 0 || processing}
            >
              {processing ? (
                <>
                  <KeenIcon icon="loading" className="animate-spin me-2" />
                  در حال پردازش...
                </>
              ) : (
                <>
                  <KeenIcon icon="check" className="me-2" />
                  پردازش ({selectedSheets.length} شیت)
                </>
              )}
            </Button>
          </div>
        </div>
      </Container>
    </>
  )
}
