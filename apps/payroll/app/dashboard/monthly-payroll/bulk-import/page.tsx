'use client'

import { PayrollPeriodSelector } from '../components/payroll-period-selector'
import { useState } from 'react'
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
import { Label } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { toast } from 'sonner'
import { KeenIcon } from '@/components/ui/keen-icon'
import { useQuery } from '@tanstack/react-query'
import { getJalaliYear, getJalaliMonth } from '@atlas/persian-date'

interface Contract {
  id: string
  name: string
  province?: string | null
  city?: string | null
}

export default function PayrollBulkImportPage() {
  const router = useRouter()
  const [contractId, setContractId] = useState('')
  const [month, setMonth] = useState(getJalaliMonth())
  const [year, setYear] = useState(getJalaliYear())
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)

  const { data: contractsData, isLoading: loadingContracts } = useQuery<{ success: boolean; data: Contract[] }>({
    queryKey: ['payroll-contracts'],
    queryFn: () => fetch('/api/payroll-contracts').then((r) => r.json()),
  })

  const contracts = contractsData?.data || []

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = Array.from(e.dataTransfer.files)
    const excelFile = files.find((f) => f.name.endsWith('.xlsx') || f.name.endsWith('.xls'))
    if (excelFile) {
      setFile(excelFile)
    } else {
      toast.error('لطفاً یک فایل Excel انتخاب کنید')
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files[0]) {
      setFile(files[0])
    }
  }

  const handleUpload = async () => {
    if (!contractId) {
      toast.error('لطفاً پیمان را انتخاب کنید')
      return
    }

    if (!month || !year) {
      toast.error('لطفاً ماه و سال را انتخاب کنید')
      return
    }

    if (!file) {
      toast.error('لطفاً فایل Excel را انتخاب کنید')
      return
    }

    setUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('contractId', contractId)
      formData.append('month', month.toString())
      formData.append('year', year.toString())

      const res = await fetch('/api/payroll-import', {
        method: 'POST',
        body: formData,
      })

      const result = await res.json()

      if (result.success) {
        toast.success('فایل با موفقیت آپلود شد')
        router.push(`/dashboard/monthly-payroll/bulk-import/${result.importId}`)
      } else {
        toast.error(result.error || 'خطا در آپلود فایل')
      }
    } catch (error) {
      console.error('Upload error:', error)
      toast.error('خطا در آپلود فایل')
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>ورود تجمیعی حقوق و دستمزد</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" onClick={() => router.push('/dashboard/monthly-payroll')}>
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
              <CardTitle>انتخاب پیمان و دوره</CardTitle>
            </CardHeader>
            <CardContent>
              <PayrollPeriodSelector
                contractId={contractId}
                onContractChange={setContractId}
                year={year}
                onYearChange={setYear}
                month={month}
                onMonthChange={setMonth}
                contracts={contracts}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>آپلود فایل Excel</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-5">
                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                    isDragging
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  }`}
                  onDragEnter={handleDragEnter}
                  onDragLeave={handleDragLeave}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                >
                  <input
                    type="file"
                    id="file-upload"
                    className="hidden"
                    accept=".xlsx,.xls"
                    onChange={handleFileSelect}
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <div className="flex flex-col items-center gap-3">
                      <KeenIcon icon="file-up" className="text-4xl text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">
                          فایل Excel را اینجا بکشید یا کلیک کنید
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          فرمت‌های پشتیبانی شده: .xlsx, .xls (حداکثر ۱۰ مگابایت)
                        </p>
                      </div>
                    </div>
                  </label>
                </div>

                {file && (
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <KeenIcon icon="file" className="text-2xl text-success" />
                      <div>
                        <p className="text-sm font-medium">{file.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {(file.size / 1024).toFixed(2)} KB
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setFile(null)}
                    >
                      <KeenIcon icon="trash" />
                    </Button>
                  </div>
                )}

                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    onClick={() => router.push('/dashboard/monthly-payroll')}
                  >
                    انصراف
                  </Button>
                  <Button
                    onClick={handleUpload}
                    disabled={!contractId || !month || !year || !file || uploading}
                  >
                    {uploading ? (
                      <>
                        <KeenIcon icon="loading" className="animate-spin me-2" />
                        در حال آپلود...
                      </>
                    ) : (
                      <>
                        <KeenIcon icon="check" className="me-2" />
                        آپلود و ادامه
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  )
}
