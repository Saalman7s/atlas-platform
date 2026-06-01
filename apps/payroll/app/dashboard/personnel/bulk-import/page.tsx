// Source: Simplified personnel bulk import entry page

'use client'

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

interface Contract {
  id: string
  name: string
  province?: string | null
  city?: string | null
}

export default function PersonnelBulkImportPage() {
  const router = useRouter()
  const [contractId, setContractId] = useState('')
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

    if (!file) {
      toast.error('لطفاً فایل Excel را انتخاب کنید')
      return
    }

    setUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('contractId', contractId)

      const res = await fetch('/api/personnel/bulk-import', {
        method: 'POST',
        body: formData,
      })

      const result = await res.json()

      if (result.success) {
        toast.success('فایل با موفقیت آپلود شد')
        router.push(`/dashboard/personnel/bulk-import/${result.importId}`)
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
            <ToolbarTitle>ورود تجمیعی پرسنل</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/personnel/bulk-import/history')}
            >
              <KeenIcon icon="time" className="me-2" />
              تاریخچه
            </Button>
            <Button variant="outline" onClick={() => router.push('/dashboard/personnel')}>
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
              <CardTitle>آپلود فایل Excel</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="contract">انتخاب پیمان *</Label>
                  <Select value={contractId} onValueChange={setContractId}>
                    <SelectTrigger id="contract">
                      <SelectValue placeholder="پیمان را انتخاب کنید" />
                    </SelectTrigger>
                    <SelectContent>
                      {contracts.map((contract) => (
                        <SelectItem key={contract.id} value={contract.id}>
                          {contract.name}
                          {contract.province && contract.city && (
                            <span className="text-muted-foreground text-xs me-2">
                              ({contract.province} - {contract.city})
                            </span>
                          )}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label>فایل Excel *</Label>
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
                    {file ? (
                      <div className="flex flex-col items-center gap-2">
                        <KeenIcon icon="file" className="text-4xl text-success" />
                        <p className="font-medium">{file.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(file.size / 1024).toFixed(2)} KB
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setFile(null)}
                        >
                          حذف فایل
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-3">
                        <KeenIcon icon="file-up" className="text-5xl text-muted-foreground" />
                        <div>
                          <p className="font-medium">
                            فایل Excel را اینجا بکشید یا کلیک کنید
                          </p>
                          <p className="text-sm text-muted-foreground mt-1">
                            فرمت‌های مجاز: .xlsx, .xls
                          </p>
                        </div>
                        <input
                          type="file"
                          accept=".xlsx,.xls"
                          onChange={handleFileSelect}
                          className="hidden"
                          id="file-input"
                        />
                        <Button
                          variant="outline"
                          onClick={() => document.getElementById('file-input')?.click()}
                        >
                          انتخاب فایل
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => router.push('/dashboard/personnel')}
                >
                  انصراف
                </Button>
                <Button
                  onClick={handleUpload}
                  disabled={!contractId || !file || uploading}
                >
                  {uploading ? (
                    <>
                      <KeenIcon icon="loading" className="me-2 animate-spin" />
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
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>راهنما</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3 text-sm text-muted-foreground">
                <p>
                  <strong>مرحله 1:</strong> پیمان مورد نظر را انتخاب کنید
                </p>
                <p>
                  <strong>مرحله 2:</strong> فایل Excel حاوی اطلاعات پرسنل را آپلود کنید
                </p>
                <p>
                  <strong>مرحله 3:</strong> در صفحه بعد، شیت و ردیف عناوین را انتخاب کنید
                </p>
                <p>
                  <strong>مرحله 4:</strong> ستون‌های فایل Excel را با فیلدهای سیستم تطبیق دهید
                </p>
                <p>
                  <strong>مرحله 5:</strong> پردازش نهایی و ثبت پرسنل
                </p>
                <div className="mt-3 p-3 bg-muted rounded-lg">
                  <p className="font-medium mb-2">فیلدهای الزامی:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>نام</li>
                    <li>نام خانوادگی</li>
                    <li>کد ملی (باید عدد باشد)</li>
                    <li>کد پرسنلی (باید عدد باشد)</li>
                  </ul>
                  <p className="font-medium mt-3 mb-2">فیلدهای اختیاری:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>موبایل (11 رقم، شروع با 09)</li>
                    <li>تاریخ استخدام</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>
    </>
  )
}
