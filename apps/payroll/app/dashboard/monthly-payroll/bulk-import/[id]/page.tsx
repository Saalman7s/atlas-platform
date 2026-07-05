'use client'
// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/saas-users/components/users.tsx

import { use, useEffect, useState } from 'react'
import { useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Container } from '@/components/common/container'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
  Label,
  Badge,
  CardHeading,
  CardToolbar,
  CardTable,
  CardFooter,
  ScrollArea,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  DataGrid,
  DataGridTable,
} from '@atlas/ui'
import { toast } from 'sonner'
import { KeenIcon } from '@/components/ui/keen-icon'
import { toJalaliDateTime } from '@atlas/persian-date'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { ColumnManagerDialog } from '../../components/column-manager-dialog'
import { MonthlyColumnVisibilityDialog } from '../../components/monthly-column-visibility-dialog'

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

interface PreviewRow {
  rowNumber: number
  cells: string[]
}

interface ColumnConfig {
  id: string
  fieldName: string
  fieldLabel: string
  category: string
  dataType: string
  isActive: boolean
  isCustom: boolean
  sortOrder: number
}

// دسته‌بندی فیلدها
const FIELD_CATEGORIES = {
  benefits: [
    'monthlySalary',
    'workerBenefit',
    'housingBenefit',
    'childrenBenefit',
    'overtimeAmount',
    'marriageBenefit',
    'attractionBonus',
    'attraction45',
    'attraction35',
    'fridayWorkAmount',
    'holidayWorkAmount',
    'missionAmount',
    'miscellaneous',
  ],
  salaryDeductions: [
    'incomeTax',
    'socialInsurance',
    'assistance',
    'clothingDeduction',
    'alimony',
    'childSupport',
    'supplementaryInsuranceVoluntary',
    'supplementaryInsuranceCommitted',
  ],
  benefitDeductions: [
    'gasCardTax',
  ],
  additionalBenefits: [
    'foodSupplement',
    'foodAllowance',
    'sportsAllowance',
    'transportAllowance',
    'schoolAllowance',
    'kindergartenAllowance',
    'birthBonus',
    'religiousBonus',
    'bonCardTotal',
    'culturalBonus',
  ],
  payment: [
    'totalIncome',
    'totalDeductions',
    'netPay',
    'gasCardGrandTotal',
    'gasCardNet',
  ],
  notes: [
    'bankAccount',
    'notes',
  ],
}

const FIELD_LABELS: Record<string, string> = {
  nationalCode: 'کد ملی',
  firstName: 'نام',
  lastName: 'نام خانوادگی',
  workDays: 'روزکار',
  vacationDays: 'مرخصی',
  overtimeHours: 'ساعت اضافه کار',
  fridayWorkDays: 'جمعه کاری',
  holidayWorkDays: 'تعطیل کاری',
  missionDays: 'ماموریت',
  jobWage: 'مزد شغل',
  seniority: 'سنوات',
  baseWage: 'مزد مبنا',
  monthlySalary: 'مزد ماهانه',
  overtimeAmount: 'اضافه کار',
  workerBenefit: 'بن کارگری',
  housingBenefit: 'حق مسکن',
  childrenCount: 'تعداد اولاد',
  childrenBenefit: 'حق اولاد',
  marriageBenefit: 'حق تاهل',
  attractionBonus: 'فوق العاده جذب',
  attraction45: 'حق جذب 45%',
  attraction35: 'حق جذب 35%',
  fridayWorkAmount: 'جمعه کاری',
  holidayWorkAmount: 'تعطیل کاری',
  missionAmount: 'ماموریت بی توقف',
  miscellaneous: 'متفرقه',
  foodSupplement: 'متمم غذا',
  foodAllowance: 'کمک هزینه غذا',
  sportsAllowance: 'سرانه ورزش',
  transportAllowance: 'ایاب و ذهاب',
  schoolAllowance: 'بازگشایی مدارس',
  kindergartenAllowance: 'مهد کودک',
  birthBonus: 'پاداش فرزندآوری',
  religiousBonus: 'اعیاد شعبانیه',
  bonCardTotal: 'بن کارت',
  culturalBonus: 'شورای فرهنگی',
  gasCardTotal: 'گاز کارت',
  totalIncome: 'کل دریافتی',
  incomeTax: 'مالیات',
  socialInsurance: 'بیمه تامین اجتماعی',
  assistance: 'مساعده',
  clothingDeduction: 'کسورات البسه',
  alimony: 'مهریه',
  childSupport: 'نفقه',
  supplementaryInsuranceVoluntary: 'بیمه تکمیلی غیرتعهدی',
  supplementaryInsuranceCommitted: 'بیمه تکمیلی تعهدی',
  totalDeductions: 'جمع کسورات',
  netPay: 'خالص پرداختی',
  gasCardGrandTotal: 'جمع مزایا',
  gasCardTax: 'مالیات گاز کارت',
  gasCardNet: 'پرداختی مزایا',
  eidBonus: 'عیدی و پاداش',
  seniorityBonus: 'پاداش سنوات',
  bankAccount: 'شماره حساب',
  notes: 'توضیحات',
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

/**
 * Helper function to get cell value from either system fields or metadata
 * @param row - The data row (can be PayrollItem or plain object)
 * @param fieldName - The field name to retrieve
 * @returns The value from the field or metadata, or null if not found
 */
const getCellValue = (row: any, fieldName: string): any => {
  // System field (direct property)
  if (fieldName in row && fieldName !== 'metadata') {
    return row[fieldName]
  }
  
  // Custom field (stored in metadata)
  if (row.metadata && typeof row.metadata === 'object') {
    return row.metadata[fieldName] ?? null
  }
  
  return null
}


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
  const [previewPage, setPreviewPage] = useState(1)
  const ITEMS_PER_PAGE = 20
  const [sheetHeaderRows, setSheetHeaderRows] = useState<Record<string, number>>({})
  const [sheetPreviewRows, setSheetPreviewRows] = useState<Record<string, PreviewRow[]>>({})
  const [columnConfigs, setColumnConfigs] = useState<ColumnConfig[]>([])
  const [columnManagerOpen, setColumnManagerOpen] = useState(false)
  const [monthlyColumnManagerOpen, setMonthlyColumnManagerOpen] = useState(false)
  const [loadingColumns, setLoadingColumns] = useState(false)

  const fetchData = async () => {
    try {
      const res = await fetch(`/api/payroll-import/${id}`)
      const result = await res.json()

      if (result.success) {
        setData(result.import)
        const report = result.import.report as any
        const sheetData = report.sheets as SheetData[]
        setSheets(sheetData)

       // ایجاد preview rows برای هر شیت
       const previews: Record<string, PreviewRow[]> = {}
       sheetData.forEach((sheet) => {
         // برای انتخاب header، همه ردیف‌ها را نگه می‌داریم (حداکثر 20 ردیف اول)
         previews[sheet.name] = sheet.rows.slice(0, 20).map((row, idx) => ({
           rowNumber: idx + 1,
           cells: row.map((cell) => String(cell || '')),
         }))
       })
       setSheetPreviewRows(previews)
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

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
    fetchData()
  }, [id])

  const fetchColumnConfigs = async () => {
    if (!id || !data?.contractId) return

    try {
      setLoadingColumns(true)
      const response = await fetch(`/api/monthly-payroll/${id}/columns`)
      
      if (!response.ok) {
        // Fallback to contract-level columns if monthly-payroll endpoint fails
        console.warn('Monthly payroll columns not found, falling back to contract columns')
        const contractResponse = await fetch(`/api/payroll-columns?contractId=${data.contractId}`)
        if (!contractResponse.ok) throw new Error('خطا در دریافت تنظیمات ستون‌ها')
        const contractResult = await contractResponse.json()
        setColumnConfigs(contractResult.columns || [])
        return
      }
      
      const result = await response.json()
      setColumnConfigs(result.columns || [])
    } catch (error) {
      console.error('Error fetching column configs:', error)
      toast.error('خطا در دریافت تنظیمات ستون‌ها')
    } finally {
      setLoadingColumns(false)
    }
  }

  useEffect(() => {
    if (id && data?.contractId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
      fetchColumnConfigs()
    }
  }, [id, data?.contractId])

  const handleSheetToggle = (sheetName: string) => {
    const isCurrentlySelected = selectedSheets.includes(sheetName)
    
    if (isCurrentlySelected) {
      // حذف شیت
      setSelectedSheets((prev) => prev.filter((s) => s !== sheetName))
      
      // اگر tab فعلی این شیت بود، tab را تغییر بده
      if (activeTab === sheetName) {
        const remaining = selectedSheets.filter((s) => s !== sheetName)
        setActiveTab(remaining.length > 0 ? remaining[0] : '')
      }
    } else {
      // اضافه کردن شیت
      setSelectedSheets((prev) => [...prev, sheetName])
      
      // تنظیم tab فعال
      if (!activeTab) {
        setActiveTab(sheetName)
      }
      
      // تنظیم پیش‌فرض header row به ردیف اول
      if (sheetHeaderRows[sheetName] === undefined) {
        setSheetHeaderRows((prev) => ({
          ...prev,
          [sheetName]: 0,
        }))
        
        // Auto-detect column mapping
        const sheet = sheets.find((s) => s.name === sheetName)
        if (sheet && sheet.rows.length > 0) {
          const headerRow = sheet.rows[0]
          const sheetMapping: Record<string, string> = {}
          headerRow.forEach((header) => {
            const normalized = String(header || '').trim()
            if (AUTO_DETECT[normalized]) {
              sheetMapping[normalized] = AUTO_DETECT[normalized]
            }
          })
          setColumnMapping((prev) => ({
            ...prev,
            [sheetName]: sheetMapping,
          }))
        }
      }
    }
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

  const handleHeaderRowChange = (sheetName: string, rowIndex: number) => {
    setSheetHeaderRows((prev) => ({
      ...prev,
      [sheetName]: rowIndex,
    }))

    // بروزرسانی column mapping با header جدید
    const sheet = sheets.find((s) => s.name === sheetName)
    if (!sheet) return

    const headerRow = sheet.rows[rowIndex]
    if (!headerRow) return

    const newHeaders = headerRow.map((h) => String(h || '').trim()).filter((h) => h !== '')

    // Auto-detect برای header های جدید
    const sheetMapping: Record<string, string> = {}
    newHeaders.forEach((header) => {
      const normalized = header.trim()
      if (AUTO_DETECT[normalized]) {
        sheetMapping[header] = AUTO_DETECT[normalized]
      }
    })

    setColumnMapping((prev) => ({
      ...prev,
      [sheetName]: sheetMapping,
    }))
  }

  const getSheetHeaders = (sheetName: string) => {
    const sheet = sheets.find((s) => s.name === sheetName)
    if (!sheet) return []
    const headerRowIndex = sheetHeaderRows[sheetName] ?? 0
    return sheet.rows[headerRowIndex]?.map((h) => String(h || '').trim()).filter((h) => h !== '') || []
  }

  // محاسبه داده‌های پیش‌نمایش
  const previewData = useMemo(() => {
    if (selectedSheets.length === 0 || !sheets.length) return []

    const allRows: any[] = []

    selectedSheets.forEach((sheetName) => {
      const sheet = sheets.find((s) => s.name === sheetName)
      if (!sheet) return

      const headerRowIndex = sheetHeaderRows[sheetName] ?? 0
      const headers = getSheetHeaders(sheetName)
      const sheetMapping = columnMapping[sheetName] || {}

      // ایجاد map برای index ستون‌ها (یکبار برای همه ردیف‌ها)
      const headerIndexMap = new Map<string, number>()
      headers.forEach((header) => {
        const idx = sheet.rows[headerRowIndex].findIndex((h) => String(h || '').trim() === header)
        if (idx !== -1) {
          headerIndexMap.set(header, idx)
        }
      })

      // فقط ردیف‌های بعد از header
      const dataRows = sheet.rows.slice(headerRowIndex + 1)

      dataRows.forEach((row) => {
        const rowData: Record<string, any> = { _sheetName: sheetName }

        headers.forEach((header) => {
          const idx = headerIndexMap.get(header)
          if (idx === undefined) return
          
          const fieldKey = sheetMapping[header]
          if (fieldKey && fieldKey !== 'ignore') {
            rowData[fieldKey] = row[idx]
          }
        })

        // فقط ردیف‌هایی که حداقل نام یا کد ملی دارند
        if (rowData.nationalCode || (rowData.firstName && rowData.lastName)) {
          allRows.push(rowData)
        }
      })
    })

    return allRows
  }, [selectedSheets, sheets, columnMapping, sheetHeaderRows])

  // دسته‌بندی ستون‌ها بر اساس column configs
  const dynamicFieldCategories = useMemo(() => {
    if (columnConfigs.length === 0) {
      return FIELD_CATEGORIES
    }

    const activeColumns = columnConfigs
      .filter((col) => col.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder)

    const categories: Record<string, string[]> = {
      benefits: [],
      salaryDeductions: [],
      benefitDeductions: [],
      additionalBenefits: [],
      payment: [],
      notes: [],
    }

    activeColumns.forEach((col) => {
      if (categories[col.category]) {
        categories[col.category].push(col.fieldName)
      }
    })

    return categories
  }, [columnConfigs])


  const totalPages = Math.ceil(previewData.length / ITEMS_PER_PAGE)
  const paginatedData = previewData.slice(
    (previewPage - 1) * ITEMS_PER_PAGE,
    previewPage * ITEMS_PER_PAGE
  )

  // استخراج ستون‌های موجود در داده‌ها
  const availableColumns = useMemo(() => {
    const cols = new Set<string>()
    
    // فقط از ردیف‌های صفحه فعلی استفاده کن (نه همه داده‌ها)
    // یا حداکثر 100 ردیف اول
    const sampleData = previewData.slice(0, Math.min(100, previewData.length))
    
    sampleData.forEach((row) => {
      for (const key in row) {
        if (key !== '_sheetName' && row[key] !== null && row[key] !== undefined && row[key] !== '') {
          cols.add(key)
        }
      }
    })
    
    return Array.from(cols)
  }, [previewData])

  // دسته‌بندی ستون‌ها
  const categorizedColumns = useMemo(() => {
    return {
      benefits: availableColumns.filter((col) => dynamicFieldCategories.benefits.includes(col)),
      salaryDeductions: availableColumns.filter((col) => dynamicFieldCategories.salaryDeductions.includes(col)),
      benefitDeductions: availableColumns.filter((col) => dynamicFieldCategories.benefitDeductions.includes(col)),
      additionalBenefits: availableColumns.filter((col) => dynamicFieldCategories.additionalBenefits.includes(col)),
      payment: availableColumns.filter((col) => dynamicFieldCategories.payment.includes(col)),
      notes: availableColumns.filter((col) => dynamicFieldCategories.notes?.includes(col)),
    }
  }, [availableColumns, dynamicFieldCategories])

  const formatNumber = (num: any) => {
    if (num === null || num === undefined || num === '') return '0'
    const parsed = typeof num === 'number' ? num : parseFloat(String(num).replace(/,/g, ''))
    return isNaN(parsed) ? '0' : parsed.toLocaleString('fa-IR')
  }

  const calculateRowTotals = (row: any) => {
    const benefits = categorizedColumns.benefits.reduce((sum, col) => {
      const val = parseFloat(String(getCellValue(row, col) || 0).replace(/,/g, ''))
      return sum + (isNaN(val) ? 0 : val)
    }, 0)

    const additionalBenefits = categorizedColumns.additionalBenefits.reduce((sum, col) => {
      const val = parseFloat(String(getCellValue(row, col) || 0).replace(/,/g, ''))
      return sum + (isNaN(val) ? 0 : val)
    }, 0)

    const salaryDeductions = categorizedColumns.salaryDeductions.reduce((sum, col) => {
      const val = parseFloat(String(getCellValue(row, col) || 0).replace(/,/g, ''))
      return sum + (isNaN(val) ? 0 : val)
    }, 0)

    const benefitDeductions = categorizedColumns.benefitDeductions.reduce((sum, col) => {
      const val = parseFloat(String(getCellValue(row, col) || 0).replace(/,/g, ''))
      return sum + (isNaN(val) ? 0 : val)
    }, 0)

    return {
      totalBenefits: benefits,
      totalAdditionalBenefits: additionalBenefits,
      totalSalaryDeductions: salaryDeductions,
      totalBenefitDeductions: benefitDeductions,
    }
  }

  const renderPreviewTable = () => {
    if (previewData.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          هیچ داده‌ای برای نمایش وجود ندارد. لطفاً حداقل یک شیت را انتخاب کنید.
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {/* Header با اطلاعات صفحه‌بندی */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            نمایش {((previewPage - 1) * ITEMS_PER_PAGE) + 1} تا {Math.min(previewPage * ITEMS_PER_PAGE, previewData.length)} از {previewData.length} نفر
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
              disabled={previewPage === 1}
            >
              <KeenIcon icon="arrow-right" />
            </Button>
            <span className="text-sm">
              صفحه {previewPage} از {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPreviewPage((p) => Math.min(totalPages, p + 1))}
              disabled={previewPage === totalPages}
            >
              <KeenIcon icon="arrow-left" />
            </Button>
          </div>
        </div>

        {/* جدول اصلی */}
        <div className="overflow-x-auto border rounded-lg">
          <table className="w-full text-xs border-collapse" dir="rtl">
            <thead className="bg-gray-100 sticky top-0">
              <tr>
                <th className="border border-gray-300 px-2 py-2 text-center font-semibold" rowSpan={2}>ردیف</th>
                <th className="border border-gray-300 px-2 py-2 text-center font-semibold" rowSpan={2}>نام و نام خانوادگی</th>
                <th className="border border-gray-300 px-2 py-2 text-center font-semibold" rowSpan={2}>کد ملی</th>
                
                {/* دسته‌بندی حقوق و مزایا */}
                {categorizedColumns.benefits.length > 0 && (
                  <th className="border border-gray-300 px-2 py-2 text-center font-semibold bg-green-50" colSpan={categorizedColumns.benefits.length}>
                    حقوق و مزایا
                  </th>
                )}
                
                {/* دسته‌بندی مزایای اضافی */}
                {categorizedColumns.additionalBenefits.length > 0 && (
                  <th className="border border-gray-300 px-2 py-2 text-center font-semibold bg-blue-50" colSpan={categorizedColumns.additionalBenefits.length}>
                    مزایای اضافی
                  </th>
                )}
                
                {/* دسته‌بندی کسورات (حقوق) */}
                {categorizedColumns.salaryDeductions.length > 0 && (
                  <th className="border border-gray-300 px-2 py-2 text-center font-semibold bg-red-50" colSpan={categorizedColumns.salaryDeductions.length}>
                    کسورات (حقوق)
                  </th>
                )}
                
                {/* دسته‌بندی کسورات (مزایا) */}
                {categorizedColumns.benefitDeductions.length > 0 && (
                  <th className="border border-gray-300 px-2 py-2 text-center font-semibold bg-orange-50" colSpan={categorizedColumns.benefitDeductions.length}>
                    کسورات (مزایا)
                  </th>
                )}
                
                {/* دسته‌بندی پرداختی */}
                {categorizedColumns.payment.length > 0 && (
                  <th className="border border-gray-300 px-2 py-2 text-center font-semibold bg-purple-50" colSpan={categorizedColumns.payment.length}>
                    پرداختی
                  </th>
                )}
              </tr>
              
              {/* ردیف دوم: نام ستون‌ها */}
              <tr>
                {categorizedColumns.benefits.map((col) => (
                  <th key={col} className="border border-gray-300 px-2 py-1.5 text-center text-[10px] bg-green-50">
                    {FIELD_LABELS[col] || col}
                  </th>
                ))}
                {categorizedColumns.additionalBenefits.map((col) => (
                  <th key={col} className="border border-gray-300 px-2 py-1.5 text-center text-[10px] bg-blue-50">
                    {FIELD_LABELS[col] || col}
                  </th>
                ))}
                {categorizedColumns.salaryDeductions.map((col) => (
                  <th key={col} className="border border-gray-300 px-2 py-1.5 text-center text-[10px] bg-red-50">
                    {FIELD_LABELS[col] || col}
                  </th>
                ))}
                {categorizedColumns.benefitDeductions.map((col) => (
                  <th key={col} className="border border-gray-300 px-2 py-1.5 text-center text-[10px] bg-orange-50">
                    {FIELD_LABELS[col] || col}
                  </th>
                ))}
                {categorizedColumns.payment.map((col) => (
                  <th key={col} className="border border-gray-300 px-2 py-1.5 text-center text-[10px] bg-purple-50">
                    {FIELD_LABELS[col] || col}
                  </th>
                ))}
              </tr>
            </thead>
            
            <tbody>
              {paginatedData.map((row, idx) => {
                const totals = calculateRowTotals(row)
                const fullName = `${row.firstName || ''} ${row.lastName || ''}`.trim()
                
                return (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="border border-gray-300 px-2 py-1.5 text-center">
                      {((previewPage - 1) * ITEMS_PER_PAGE) + idx + 1}
                    </td>
                    <td className="border border-gray-300 px-2 py-1.5 text-center">
                      {fullName || '-'}
                    </td>
                    <td className="border border-gray-300 px-2 py-1.5 text-center">
                      {row.nationalCode || '-'}
                    </td>
                    
                    {/* حقوق و مزایا */}
                    {categorizedColumns.benefits.map((col) => (
                      <td key={col} className="border border-gray-300 px-2 py-1.5 text-center bg-green-50/30">
                        {formatNumber(getCellValue(row, col))}
                      </td>
                    ))}
                    
                    {/* مزایای اضافی */}
                    {categorizedColumns.additionalBenefits.map((col) => (
                      <td key={col} className="border border-gray-300 px-2 py-1.5 text-center bg-blue-50/30">
                        {formatNumber(getCellValue(row, col))}
                      </td>
                    ))}
                    
                    {/* کسورات (حقوق) */}
                    {categorizedColumns.salaryDeductions.map((col) => (
                      <td key={col} className="border border-gray-300 px-2 py-1.5 text-center bg-red-50/30">
                        {formatNumber(getCellValue(row, col))}
                      </td>
                    ))}
                    
                    {/* کسورات (مزایا) */}
                    {categorizedColumns.benefitDeductions.map((col) => (
                      <td key={col} className="border border-gray-300 px-2 py-1.5 text-center bg-orange-50/30">
                        {formatNumber(getCellValue(row, col))}
                      </td>
                    ))}
                    
                    {/* پرداختی */}
                    {categorizedColumns.payment.map((col) => (
                      <td key={col} className="border border-gray-300 px-2 py-1.5 text-center bg-purple-50/30 font-semibold">
                        {formatNumber(getCellValue(row, col))}
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* توضیحات */}
        {categorizedColumns.notes.length > 0 && (
          <div className="text-xs text-muted-foreground">
            <strong>توضیحات:</strong> ستون‌های {categorizedColumns.notes.map(col => FIELD_LABELS[col] || col).join('، ')} در metadata ذخیره می‌شوند.
          </div>
        )}
      </div>
    )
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
              variant="secondary"
              onClick={() => setColumnManagerOpen(true)}
            >
              <KeenIcon icon="setting-2" className="me-2" />
              مدیریت ستون‌ها
            </Button>
            <Button
              variant="outline"
              onClick={() => setMonthlyColumnManagerOpen(true)}
            >
              <KeenIcon icon="eye" className="me-2" />
              ستون‌های این لیست حقوق
            </Button>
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
                    className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50"
                  >
                    <Checkbox
                      id={`sheet-${sheet.name}`}
                      checked={selectedSheets.includes(sheet.name)}
                      onCheckedChange={() => handleSheetToggle(sheet.name)}
                    />
                    <label htmlFor={`sheet-${sheet.name}`} className="flex-1 cursor-pointer">
                      <p className="text-sm font-medium">{sheet.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {sheet.rows.length} ردیف، {sheet.headers.length} ستون
                      </p>
                    </label>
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
                    const headers = getSheetHeaders(sheetName)

                    return (
                      <TabsContent key={sheetName} value={sheetName}>
                        <div className="space-y-4">
                          {/* انتخاب ردیف header */}
                          {sheetPreviewRows[sheetName] && (
                            <div className="space-y-2">
                              <Label>ردیف عناوین ستون‌ها</Label>
                              <Select
                                value={String(sheetHeaderRows[sheetName] ?? 0)}
                                onValueChange={(value) => handleHeaderRowChange(sheetName, Number(value))}
                              >
                               <SelectTrigger>
                                 <SelectValue placeholder="ردیف عناوین را انتخاب کنید" />
                               </SelectTrigger>
                              <SelectContent>
                                {sheetPreviewRows[sheetName].map((row, index) => (
                                   <SelectItem key={index} value={String(index)}>
                                    <div className="flex gap-2 text-xs font-mono">
                                       <span className="font-bold">ردیف {row.rowNumber}:</span>
                                      <span className="text-muted-foreground">
                                         {row.cells.slice(0, 5).join(' | ')}
                                         {row.cells.length > 5 && ' | ...'}
                                        </span>
                                      </div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {headers.map((header, idx) => (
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
                            <PreviewTable sheet={sheet} headerRowIndex={sheetHeaderRows[sheetName] ?? 0} />
                          </div>
                        </div>
                      </TabsContent>
                    )
                  })}
                </Tabs>
              </CardContent>
            </Card>
          )}

          {/* Card پیش‌نمایش فیش‌های حقوقی */}
          {selectedSheets.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>پیش‌نمایش فیش‌های حقوقی</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  نمایش {previewData.length} فیش حقوقی از شیت‌های انتخاب شده
                </p>
              </CardHeader>
              <CardContent>{renderPreviewTable()}</CardContent>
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

      <ColumnManagerDialog
        open={columnManagerOpen}
        onOpenChange={setColumnManagerOpen}
        contractId={data.contractId}
        onColumnsChanged={fetchColumnConfigs}
      />

      <MonthlyColumnVisibilityDialog
        open={monthlyColumnManagerOpen}
        onOpenChange={setMonthlyColumnManagerOpen}
        monthlyPayrollId={id}
        onColumnsChanged={fetchColumnConfigs}
      />
    </>
  )
}

// کامپوننت جداگانه برای جدول پیش‌نمایش
function PreviewTable({ sheet, headerRowIndex }: { sheet: SheetData; headerRowIndex: number }) {
  const headerRow = sheet.rows[headerRowIndex] || []
  const validHeaders = headerRow
    .map((h) => String(h || '').trim())
    .filter((h) => h !== '')
  
  const dataRows = sheet.rows.slice(headerRowIndex + 1, headerRowIndex + 6)
  
  const previewRows = dataRows.map((row, idx) => {
    const rowObj: any = { _id: idx }
    validHeaders.forEach((header) => {
      const colIdx = headerRow.findIndex((h) => String(h || '').trim() === header)
      if (colIdx !== -1) {
        rowObj[header] = row[colIdx]
      }
    })
    return rowObj
  })

  const columns: ColumnDef<any>[] = [
    {
      id: '_id',
      accessorKey: '_id',
      header: 'ردیف',
      size: 60,
      cell: ({ getValue }) => (
        <div className="text-center text-sm font-medium text-gray-800">
          {(getValue() as number) + 1}
        </div>
      ),
    },
    ...validHeaders.map((header) => ({
      id: header,
      accessorKey: header,
      header: header,
      size: 150,
      cell: ({ getValue }: any) => {
        const value = getValue()
        return (
          <div className="text-sm text-gray-700 truncate" title={String(value || '')}>
            {String(value || '')}
          </div>
        )
      },
    })),
  ]

  const table = useReactTable({
    data: previewRows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle className="text-base">
            پیش‌نمایش (۵ ردیف اول)
          </CardTitle>
        </CardHeading>
      </CardHeader>
      
      <CardTable>
        <ScrollArea className="w-full">
          <DataGrid
        table={table}
        recordCount={previewRows.length}
        isLoading={false}
        tableLayout={{
          cellBorder: true,
        }}
      >
            <DataGridTable />
      </DataGrid>
        </ScrollArea>
      </CardTable>
    </Card>
  )
}
