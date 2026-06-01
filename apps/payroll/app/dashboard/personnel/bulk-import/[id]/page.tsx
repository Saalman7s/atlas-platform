'use client'

import { useEffect, useState } from 'react'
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
import { Badge } from '@atlas/ui'
import { toast } from 'sonner'
import { KeenIcon } from '@/components/ui/keen-icon'
import { toJalaliDateTime } from '@atlas/persian-date'

interface ImportDetail {
  id: string
  contractId: string
  fileName: string
  fileSize: number
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  uploadedAt: string
  processedAt: string | null
  errorMessage: string | null
  columnMapping: Record<string, string> | null
  summary: {
    totalRows: number
    headers: string[]
    sampleData: any[]
    created?: number
    updated?: number
    skipped?: number
    errors?: number
  }
  report?: Array<{
    rowNumber: number
    status: 'created' | 'updated' | 'skipped' | 'error'
    message: string
    data?: {
      firstName?: string
      lastName?: string
      nationalCode?: string
      personnelCode?: string
    }
  }>
  importMode: string
  overwriteExisting: boolean
  contract: {
    id: string
    name: string
    province?: string | null
    city?: string | null
  }
  uploadedBy: {
    name: string
  }
  sheetName?: string | null
  headerRow?: number
  availableSheets?: string[] | null
}

// Field definitions for personnel
const FIELD_DEFINITIONS = [
  { key: 'firstName', label: 'نام', required: true },
  { key: 'lastName', label: 'نام خانوادگی', required: true },
  { key: 'nationalCode', label: 'کد ملی', required: true },
  { key: 'mobile', label: 'موبایل', required: false },
  { key: 'personnelCode', label: 'کد پرسنلی', required: true },
  { key: 'joinDate', label: 'تاریخ استخدام', required: false },
]

export default function PersonnelBulkImportDetailPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const [importId, setImportId] = useState<string>('')
  
  const router = useRouter()
  const [data, setData] = useState<ImportDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({})
  const [importMode, setImportMode] = useState<'CREATE' | 'UPDATE' | 'UPSERT'>('UPSERT')
  const [overwriteExisting, setOverwriteExisting] = useState(false)

  useEffect(() => {
    params.then(({ id }) => setImportId(id))
  }, [params])

  useEffect(() => {
    if (!importId) return
    fetchData()
  }, [importId])

  const fetchData = async () => {
    if (!importId) return
    
    setLoading(true)
    try {
      const res = await fetch(`/api/personnel/bulk-import/${importId}`)
      const result = await res.json()

      if (result.success) {
        setData(result.import)
        
        // Initialize column mapping with auto-detected values
        if (result.import.columnMapping) {
          setColumnMapping(result.import.columnMapping)
        } else {
          // Auto-detect common column names
          const autoMapping: Record<string, string> = {}
          const headers = result.import.summary.headers || []
          
          headers.forEach((header: string, index: number) => {
            const normalized = header.trim()
            // Create unique value with index
            const uniqueValue = `${header}__${index}`
            
            if (normalized === 'نام' || normalized === 'نام کارمند') {
              autoMapping['firstName'] = uniqueValue
            } else if (normalized === 'نام خانوادگی' || normalized === 'نام خانوادگي') {
              autoMapping['lastName'] = uniqueValue
            } else if (normalized === 'کد ملی' || normalized === 'کد ملي' || normalized === 'کدملی') {
              autoMapping['nationalCode'] = uniqueValue
            } else if (normalized === 'موبایل' || normalized === 'شماره موبایل' || normalized === 'تلفن همراه') {
              autoMapping['mobile'] = uniqueValue
            } else if (normalized === 'کد پرسنلی' || normalized === 'کد پرسنلي' || normalized === 'کد') {
              autoMapping['personnelCode'] = uniqueValue
            } else if (normalized === 'تاریخ استخدام' || normalized === 'تاریخ شروع کار') {
              autoMapping['joinDate'] = uniqueValue
            }
          })
          
          setColumnMapping(autoMapping)
        }
        
        setImportMode(result.import.importMode || 'UPSERT')
        setOverwriteExisting(result.import.overwriteExisting || false)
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

  const handleProcess = async () => {
    // Validate required fields are mapped
    const missingFields = FIELD_DEFINITIONS.filter(
      (field) => 
        field.required && 
        (!columnMapping[field.key] || columnMapping[field.key] === '__NONE__')
    )

    if (missingFields.length > 0) {
      toast.error(
        `لطفاً ستون‌های زیر را تطبیق دهید: ${missingFields.map((f) => f.label).join('، ')}`
      )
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
        <div className="flex items-center justify-center h-64">
          <KeenIcon icon="loading" className="text-4xl animate-spin" />
        </div>
      </Container>
    )
  }

  if (!data) {
    return (
      <Container>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">اطلاعات یافت نشد</p>
          </CardContent>
        </Card>
      </Container>
    )
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'primary' | 'secondary' | 'success' | 'destructive'> = {
      PENDING: 'primary',
      PROCESSING: 'secondary',
      COMPLETED: 'success',
      FAILED: 'destructive',
    }
    const labels: Record<string, string> = {
      PENDING: 'در انتظار',
      PROCESSING: 'در حال پردازش',
      COMPLETED: 'تکمیل شده',
      FAILED: 'خطا',
    }
    return (
      <Badge variant={variants[status] || 'primary'}>
        {labels[status] || status}
      </Badge>
    )
  }

  const availableHeaders = data.summary.headers || []
  const sampleData = data.summary.sampleData || []

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>جزئیات ورود تجمیعی پرسنل</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/personnel/bulk-import')}
            >
              <KeenIcon icon="arrow-right" className="me-2" />
              بازگشت
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container className="overflow-hidden">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          {/* Header Info */}
          <Card>
            <CardHeader>
                <div className="flex flex-col gap-2">
                  <CardTitle>{data.fileName}</CardTitle>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>پیمان: {data.contract.name}</span>
                    {data.sheetName && <span>Sheet: {data.sheetName}</span>}
                    <span>ردیف هدر: {data.headerRow}</span>
                    <span>آپلودکننده: {data.uploadedBy.name}</span>
                    <span>تاریخ: {toJalaliDateTime(new Date(data.uploadedAt))}</span>
                    <span>حجم: {(data.fileSize / 1024).toFixed(2)} KB</span>
                    <span>تعداد ردیف: {data.summary.totalRows}</span>
                  </div>
                </div>
                {getStatusBadge(data.status)}
            </CardHeader>
          </Card>

          {/* Error Message */}
          {data.errorMessage && (
            <Card className="border-destructive">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <KeenIcon icon="information-circle" className="text-xl text-destructive mt-0.5" />
                  <div>
                    <h4 className="font-medium text-destructive mb-1">خطا در پردازش</h4>
                    <p className="text-sm text-muted-foreground">{data.errorMessage}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Column Mapping */}
          {data.status === 'PENDING' && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>تطبیق ستون‌ها</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <p className="text-sm text-muted-foreground">
                    لطفاً هر ستون Excel را با فیلد مربوطه در سیستم تطبیق دهید. فیلدهای ستاره‌دار الزامی هستند.
                  </p>

                  <div className="flex flex-wrap gap-4">
                    {FIELD_DEFINITIONS.map((field) => (
                      <div key={field.key} className="flex flex-col gap-2 w-full md:w-[calc(50%-0.5rem)]">
                        <label className="text-sm font-medium">
                          {field.label}
                          {field.required && <span className="text-destructive ms-1">*</span>}
                        </label>
                        <Select
                          value={columnMapping[field.key] || ''}
                          onValueChange={(value) =>
                            setColumnMapping((prev) => ({ ...prev, [field.key]: value }))
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="انتخاب ستون" />
                        </SelectTrigger>
                        <SelectContent className="max-w-[400px]">
                          <SelectItem value="__NONE__">-- انتخاب نکنید --</SelectItem>
                          {availableHeaders.map((header, index) => {
                            // Create unique value by combining header with index
                            const uniqueValue = `${header}__${index}`
                            // Count occurrences to show duplicate indicator
                            const occurrences = availableHeaders.filter(h => h === header).length
                            let displayName = occurrences > 1 ? `${header} (${index + 1})` : header
                            
                            // Truncate long names (max 50 chars)
                            if (displayName.length > 50) {
                              displayName = displayName.substring(0, 47) + '...'
                            }
                            
                            return (
                              <SelectItem key={uniqueValue} value={uniqueValue} title={occurrences > 1 ? `${header} (${index + 1})` : header}>
                                {displayName}
                              </SelectItem>
                            )
                          })}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Import Mode */}
              <Card>
                <CardHeader>
                  <CardTitle>حالت ورود داده</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <Select value={importMode} onValueChange={(v: any) => setImportMode(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CREATE">
                        فقط ایجاد (CREATE) - پرسنل جدید اضافه شود، موجودی‌ها نادیده گرفته شوند
                      </SelectItem>
                      <SelectItem value="UPDATE">
                        فقط به‌روزرسانی (UPDATE) - فقط پرسنل موجود به‌روز شود
                      </SelectItem>
                      <SelectItem value="UPSERT">
                        ایجاد یا به‌روزرسانی (UPSERT) - پرسنل جدید اضافه و موجودی‌ها به‌روز شوند
                      </SelectItem>
                    </SelectContent>
                  </Select>

                  {importMode === 'UPDATE' || importMode === 'UPSERT' ? (
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={overwriteExisting}
                        onChange={(e) => setOverwriteExisting(e.target.checked)}
                        className="rounded"
                      />
                      <span className="text-sm">
                        بازنویسی فیلدهای موجود (اگر فعال نباشد، فقط فیلدهای خالی پر می‌شوند)
                      </span>
                    </label>
                  ) : null}
                </CardContent>
              </Card>

              {/* Sample Data Preview */}
              <Card>
                <CardHeader>
                  <CardTitle>پیش‌نمایش داده‌های map شده (۵ ردیف اول)</CardTitle>
                </CardHeader>
                <CardContent>
                  {Object.keys(columnMapping).filter(k => columnMapping[k] && columnMapping[k] !== '__NONE__').length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">
                      هیچ ستونی map نشده است. لطفاً ابتدا ستون‌ها را تطبیق دهید.
                    </p>
                  ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          {FIELD_DEFINITIONS.map((field) => {
                            const mappedColumn = columnMapping[field.key]
                            if (!mappedColumn || mappedColumn === '__NONE__') return null
                            
                            return (
                              <th key={field.key} className="p-2 text-start font-medium">
                                {field.label}
                            </th>
                            )
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {sampleData.map((row, idx) => (
                          <tr key={idx} className="border-b">
                            {FIELD_DEFINITIONS.map((field) => {
                              const mappedColumn = columnMapping[field.key]
                              if (!mappedColumn || mappedColumn === '__NONE__') return null
                              
                              // Extract actual column name (remove __index suffix if present)
                              const actualColumn = mappedColumn.includes('__') 
                                ? mappedColumn.split('__')[0]
                                : mappedColumn
                              
                              const value = row[actualColumn]
                              
                              return (
                                <td key={`${idx}-${field.key}`} className="p-2">
                                  {value !== null && value !== undefined
                                    ? String(value)
                                  : '-'}
                              </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  )}
                </CardContent>
              </Card>

              {/* Process Button */}
              <Card>
                <CardContent className="p-4">
                  <Button
                    onClick={handleProcess}
                    disabled={processing}
                    className="w-full"
                    size="lg"
                  >
                    {processing ? (
                      <>
                        <KeenIcon icon="loading" className="me-2 animate-spin" />
                        در حال پردازش...
                      </>
                    ) : (
                      <>
                        <KeenIcon icon="check" className="me-2" />
                        شروع پردازش و ورود داده‌ها
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </>
          )}

          {/* Completed Summary */}
          {data.status === 'COMPLETED' && (
            <Card>
              <CardHeader>
                <CardTitle>خلاصه نتایج</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-sm text-muted-foreground">کل</span>
                    <span className="text-2xl font-bold">{data.summary.totalRows}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-sm text-muted-foreground">ایجاد شده</span>
                    <span className="text-2xl font-bold text-success">{data.summary.created || 0}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-sm text-muted-foreground">به‌روز شده</span>
                    <span className="text-2xl font-bold text-info">{data.summary.updated || 0}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-sm text-muted-foreground">خطا</span>
                    <span className="text-2xl font-bold text-destructive">{data.summary.errors || 0}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Error Details Table */}
          {data.status === 'COMPLETED' && data.report && Array.isArray(data.report) && data.report.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>جزئیات پردازش ({data.report.length} ردیف)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-start p-2">ردیف</th>
                        <th className="text-start p-2">وضعیت</th>
                        <th className="text-start p-2">نام</th>
                        <th className="text-start p-2">کد ملی</th>
                        <th className="text-start p-2">کد پرسنلی</th>
                        <th className="text-start p-2">پیام</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.report.map((row: any, index: number) => (
                        <tr 
                          key={index} 
                          className={`border-b ${
                            row.status === 'error' ? 'bg-destructive/5' : 
                            row.status === 'created' ? 'bg-success/5' : 
                            row.status === 'updated' ? 'bg-info/5' : 
                            'bg-muted/5'
                          }`}
                        >
                          <td className="p-2">{row.rowNumber}</td>
                          <td className="p-2">
                            <Badge 
                              variant={
                                row.status === 'error' ? 'destructive' : 
                                row.status === 'created' ? 'success' : 
                                row.status === 'updated' ? 'info' : 
                                'secondary'
                              }
                            >
                              {row.status === 'error' ? 'خطا' : 
                               row.status === 'created' ? 'ایجاد شد' : 
                               row.status === 'updated' ? 'به‌روز شد' : 
                               row.status === 'skipped' ? 'رد شد' : 
                               row.status}
                            </Badge>
                          </td>
                          <td className="p-2">
                            {row.data?.firstName} {row.data?.lastName}
                          </td>
                          <td className="p-2 font-mono text-xs">
                            {row.data?.nationalCode}
                          </td>
                          <td className="p-2 font-mono text-xs">
                            {row.data?.personnelCode}
                          </td>
                          <td className="p-2 text-xs">{row.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </Container>
    </>
  )
}
