'use client'

import { useEffect, useState } from 'react'
import * as XLSX from 'xlsx'
import { useRouter } from 'next/navigation'
import { Container } from '@/components/common/container'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar'
import { Button } from '@atlas/ui'
import { toast } from 'sonner'
import { KeenIcon } from '@/components/ui/keen-icon'
import {
  ImportInfoCard,
  SheetSelector,
  HeaderRowSelector,
  ColumnMapping,
  ImportOptions,
  ImportResults,
  FIELD_DEFINITIONS,
  type ImportDetail,
} from './_components'

export default function PersonnelBulkImportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const [importId, setImportId] = useState<string>('')
  const router = useRouter()
  const [data, setData] = useState<ImportDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)

  // New states for sheet and header selection
  const [selectedSheet, setSelectedSheet] = useState<string>('')
  const [headerRowIndex, setHeaderRowIndex] = useState<number | null>(null)
  const [previewRows, setPreviewRows] = useState<Array<{ rowNumber: number; cells: string[] }>>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [dataRows, setDataRows] = useState<any[]>([])

  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({})
  const [importMode, setImportMode] = useState<'CREATE' | 'UPDATE' | 'UPSERT'>('UPSERT')
  const [overwriteExisting, setOverwriteExisting] = useState(false)

  useEffect(() => {
    params.then(({ id }) => setImportId(id))
  }, [params])

  const fetchData = async () => {
    if (!importId) return

    setLoading(true)
    try {
      const res = await fetch(`/api/personnel/bulk-import/${importId}`)
      const result = await res.json()

      if (result.success) {
        setData(result.import)

        // Set first sheet as default if available
        if (result.import.summary?.availableSheets?.length > 0) {
          setSelectedSheet(result.import.summary.availableSheets[0])
        }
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
    if (!importId) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetching effect
    fetchData()
  }, [importId])

  // Update preview rows when sheet changes
  useEffect(() => {
    if (!selectedSheet || !data?.summary?.workbookData) return

    try {
      // Decode workbook from base64
      const workbookData = data.summary.workbookData
      const buffer = Buffer.from(workbookData, 'base64')
      const workbook = XLSX.read(buffer, { type: 'buffer' })

      // Get selected sheet
      const worksheet = workbook.Sheets[selectedSheet]
      if (!worksheet) {
        toast.error('شیت انتخاب شده یافت نشد')
        return
      }

      // Read first 10 rows from selected sheet
      const jsonData = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: null,
        raw: false,
      }) as any[][]

      const first10Rows = jsonData.slice(0, 10).map((row, index) => ({
        rowNumber: index + 1,
        cells: row.map((cell: any) => (cell !== null && cell !== undefined ? String(cell) : '')),
      }))

      // eslint-disable-next-line react-hooks/set-state-in-effect -- derived from XLSX parse; effect also drives the toast side effect below
      setPreviewRows(first10Rows)

      // Reset header row selection when sheet changes
      setHeaderRowIndex(null)
      setHeaders([])
      setDataRows([])
      setColumnMapping({})
    } catch (error: any) {
      console.error('Error loading preview:', error)
      toast.error('خطا در بارگذاری پیش‌نمایش')
    }
  }, [selectedSheet, data])

  const autoDetectMapping = (headers: string[]) => {
    const mapping: Record<string, string> = {}

    headers.forEach((header, index) => {
      const normalized = header.trim()
      const uniqueValue = `${header}__${index}`

      if (normalized === 'نام' || normalized === 'نام کارمند') mapping['firstName'] = uniqueValue
      else if (normalized === 'نام خانوادگی' || normalized === 'نام خانوادگي')
        mapping['lastName'] = uniqueValue
      else if (normalized === 'کد ملی' || normalized === 'کد ملي' || normalized === 'کدملی')
        mapping['nationalCode'] = uniqueValue
      else if (normalized === 'موبایل' || normalized === 'شماره موبایل' || normalized === 'تلفن همراه')
        mapping['mobile'] = uniqueValue
      else if (normalized === 'کد پرسنلی' || normalized === 'کد پرسنلي' || normalized === 'کد')
        mapping['personnelCode'] = uniqueValue
      else if (normalized === 'تاریخ استخدام' || normalized === 'تاریخ شروع کار')
        mapping['joinDate'] = uniqueValue
    })

    setColumnMapping(mapping)
  }

  // Extract columns after sheet and header row selection
  useEffect(() => {
    if (!selectedSheet || headerRowIndex === null || !data?.summary?.workbookData) return

    try {
      // Decode workbook from base64
      const workbookData = data.summary.workbookData
      const buffer = Buffer.from(workbookData, 'base64')
      const workbook = XLSX.read(buffer, { type: 'buffer' })

      // Get selected sheet
      const worksheet = workbook.Sheets[selectedSheet]
      if (!worksheet) {
        toast.error('شیت انتخاب شده یافت نشد')
        return
      }

      const jsonData = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        defval: null,
        raw: false, // Convert all values to strings
      }) as any[][]

      // Extract headers from selected row
      const headerRow = jsonData[headerRowIndex]
      if (!headerRow) {
        toast.error('ردیف عناوین خالی است')
        return
      }

      const extractedHeaders = headerRow
        .map((h: any) => String(h || '').trim())
        .filter((h: string) => h !== '')

      if (extractedHeaders.length === 0) {
        toast.error('هیچ عنوانی در ردیف انتخاب شده یافت نشد')
        return
      }

      // Extract all data rows after header
      const extractedDataRows = jsonData
        .slice(headerRowIndex + 1)
        .filter((row: any[]) =>
          row.some((cell: any) => cell !== null && cell !== undefined && String(cell).trim() !== '')
        )
        .map((row: any[]) => {
          const obj: Record<string, any> = {}
          extractedHeaders.forEach((header: string, index: number) => {
            obj[header] = row[index]
          })
          return obj
        })

      // eslint-disable-next-line react-hooks/set-state-in-effect -- derived from XLSX parse; effect also drives the toast side effect below
      setHeaders(extractedHeaders)
      setDataRows(extractedDataRows)

      // Auto-detect column mapping
      autoDetectMapping(extractedHeaders)
    } catch (error: any) {
      console.error('Error extracting columns:', error)
      toast.error('خطا در استخراج ستون‌ها')
    }
  }, [selectedSheet, headerRowIndex, data])

  const handleProcess = async () => {
    // Validate required fields are mapped
    const missingFields = FIELD_DEFINITIONS.filter(
      (field) => field.required && (!columnMapping[field.key] || columnMapping[field.key] === '__NONE__')
    )

    if (missingFields.length > 0) {
      toast.error(`لطفاً ستون‌های زیر را تطبیق دهید: ${missingFields.map((f) => f.label).join('، ')}`)
      return
    }

    if (!selectedSheet) {
      toast.error('لطفاً شیت را انتخاب کنید')
      return
    }

    if (headerRowIndex === null) {
      toast.error('لطفاً ردیف عناوین را انتخاب کنید')
      return
    }

    setProcessing(true)

    try {
      // Filter out __NONE__ values from columnMapping
      const cleanedMapping = Object.fromEntries(
        Object.entries(columnMapping).filter(([_, value]) => value && value !== '__NONE__')
      )

      const res = await fetch(`/api/personnel/bulk-import/${importId}/process`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheetName: selectedSheet,
          headerRow: headerRowIndex,
          columnMapping: cleanedMapping,
          importMode,
          overwriteExisting,
        }),
      })

      const result = await res.json()

      if (result.success) {
        toast.success('پردازش با موفقیت انجام شد')
        fetchData() // Refresh data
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
        <div className="flex items-center justify-center min-h-[400px]">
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
            <ToolbarTitle>جزئیات ورود دسته‌ای</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" onClick={() => router.back()}>
              <KeenIcon icon="arrow-right" className="me-2" />
              بازگشت
            </Button>
          </ToolbarActions>
        </Toolbar>

        <div className="grid gap-5 lg:gap-7.5">
          {/* Import Info Card */}
          <ImportInfoCard data={data} />

          {/* Step 1: Select Sheet */}
          {data.summary?.availableSheets && (
            <SheetSelector
              availableSheets={data.summary.availableSheets}
              selectedSheet={selectedSheet}
              onSheetChange={setSelectedSheet}
            />
          )}

          {/* Step 2: Select Header Row */}
          {selectedSheet && previewRows.length > 0 && (
            <HeaderRowSelector
              previewRows={previewRows}
              headerRowIndex={headerRowIndex}
              onHeaderRowChange={setHeaderRowIndex}
            />
          )}

          {/* Step 3: Column Mapping */}
          {headers.length > 0 && (
            <ColumnMapping
              headers={headers}
              dataRowsCount={dataRows.length}
              columnMapping={columnMapping}
              onMappingChange={setColumnMapping}
            />
          )}

          {/* Step 4: Import Options */}
          {headers.length > 0 && (
            <ImportOptions
              importMode={importMode}
              overwriteExisting={overwriteExisting}
              processing={processing}
              onImportModeChange={setImportMode}
              onOverwriteChange={setOverwriteExisting}
              onProcess={handleProcess}
            />
          )}

          {/* Results */}
          <ImportResults data={data} />
        </div>
      </Container>
    </>
  )
}
