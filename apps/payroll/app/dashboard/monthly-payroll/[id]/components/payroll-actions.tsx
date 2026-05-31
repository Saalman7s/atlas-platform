// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-danger-zone.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { KeenIcon } from '@/components/ui/keen-icon'
import { BulkImageUploadSheet } from './bulk-image-upload-sheet'
import { ImportPayrollSheet } from '../../components/import-payroll-sheet'
import { toast } from 'sonner'

interface MonthlyPayroll {
  id: string
  month: number
  year: number
  status: string
  importMethod: 'excel' | 'image'
}

interface PayrollActionsProps {
  payroll: MonthlyPayroll | undefined
  isLoading: boolean
}

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  draft: { label: 'پیش‌نویس', variant: 'warning' },
  finalized: { label: 'نهایی شده', variant: 'info' },
  paid: { label: 'پرداخت شده', variant: 'success' },
}

const STATUS_TRANSITIONS: Record<string, { next: string; label: string; description: string }> = {
  draft: { 
    next: 'finalized', 
    label: 'نهایی کردن', 
    description: 'با نهایی کردن، امکان ویرایش فیش‌های حقوقی وجود نخواهد داشت.' 
  },
  finalized: { 
    next: 'paid', 
    label: 'ثبت پرداخت', 
    description: 'با ثبت پرداخت، این حقوق به عنوان پرداخت شده ثبت می‌شود.' 
  },
}

const PayrollActions = ({ payroll, isLoading }: PayrollActionsProps) => {
  const router = useRouter()
  const [statusLoading, setStatusLoading] = useState(false)
  const [uploadSheetOpen, setUploadSheetOpen] = useState(false)
  const [importSheetOpen, setImportSheetOpen] = useState(false)

  if (isLoading || !payroll) {
    return (
      <div className="space-y-5">
        <Card>
          <CardContent className="p-6">
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  const config = statusConfig[payroll.status] || { label: payroll.status, variant: 'info' as const }
  const transition = STATUS_TRANSITIONS[payroll.status]
  const isExcelMethod = payroll.importMethod === 'excel'
  const isImageMethod = payroll.importMethod === 'image'

  async function handleStatusChange(nextStatus: string) {
    setStatusLoading(true)
    try {
      const response = await fetch(`/api/monthly-payroll/${payroll!.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })

      if (!response.ok) {
        throw new Error('خطا در تغییر وضعیت')
      }

      toast.success('وضعیت با موفقیت تغییر کرد')
      window.location.reload()
    } catch (error) {
      toast.error('خطا در تغییر وضعیت')
      setStatusLoading(false)
    } finally {
      // Don't set loading to false here because we're reloading the page
    }
  }

  function handleExport() {
    window.location.href = `/api/monthly-payroll/${payroll!.id}/export`
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>وضعیت حقوق</CardTitle>
          <CardDescription>
            وضعیت فعلی و عملیات‌های قابل انجام
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <p className="font-medium mb-1">وضعیت فعلی</p>
              <Badge variant={config.variant} appearance="light">
                {config.label}
              </Badge>
            </div>
            {transition && (
              <Button
                variant="primary"
                onClick={() => handleStatusChange(transition.next)}
                disabled={statusLoading}
              >
                {statusLoading ? (
                  <KeenIcon icon="loading" className="size-4 animate-spin" />
                ) : (
                  <KeenIcon icon="check" className="me-2" />
                )}
                {transition.label}
              </Button>
            )}
          </div>
          {transition && (
            <p className="text-sm text-muted-foreground">
              {transition.description}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>عملیات</CardTitle>
          <CardDescription>
            عملیات‌های قابل انجام روی این حقوق ماهانه
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <p className="font-medium mb-1">بارگذاری مجدد اکسل</p>
              <p className="text-sm text-muted-foreground">
                {isImageMethod 
                  ? 'این دوره با تصویر ایجاد شده، نمی‌توان اکسل اضافه کرد'
                  : 'بارگذاری مجدد فایل اکسل حقوق و دستمزد'
                }
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setImportSheetOpen(true)}
              disabled={isImageMethod}
              title={isImageMethod ? 'این دوره با تصویر ایجاد شده، نمی‌توان اکسل اضافه کرد' : ''}
            >
              <KeenIcon icon="file-up" className="me-2" />
              بارگذاری اکسل
            </Button>
          </div>

          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <p className="font-medium mb-1">آپلود دسته‌ای تصاویر فیش</p>
              <p className="text-sm text-muted-foreground">
                {isExcelMethod
                  ? 'این دوره با اکسل ایجاد شده، برای تغییر اکسل را مجدد آپلود کنید'
                  : 'آپلود تصاویر فیش حقوقی برای تمام پرسنل'
                }
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setUploadSheetOpen(true)}
              disabled={isExcelMethod}
              title={isExcelMethod ? 'این دوره با اکسل ایجاد شده، برای تغییر اکسل را مجدد آپلود کنید' : ''}
            >
              <KeenIcon icon="file-up" className="me-2" />
              آپلود
            </Button>
          </div>

          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <p className="font-medium mb-1">دانلود فایل اکسل</p>
              <p className="text-sm text-muted-foreground">
                {isImageMethod
                  ? 'این دوره با تصویر ایجاد شده، دانلود اکسل امکان‌پذیر نیست'
                  : 'دانلود اطلاعات حقوق در قالب فایل Excel'
                }
              </p>
            </div>
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={isImageMethod}
              title={isImageMethod ? 'این دوره با تصویر ایجاد شده، دانلود اکسل امکان‌پذیر نیست' : ''}
            >
              <KeenIcon icon="file-down" className="me-2" />
              دانلود
            </Button>
          </div>
        </CardContent>
      </Card>

      <BulkImageUploadSheet
        open={uploadSheetOpen}
        onOpenChange={setUploadSheetOpen}
        monthlyPayrollId={payroll.id}
        onSuccess={() => router.refresh()}
      />

      <ImportPayrollSheet
        open={importSheetOpen}
        onOpenChange={setImportSheetOpen}
        onSuccess={() => router.refresh()}
        existingPayrollId={payroll.id}
      />
    </div>
  )
}

export default PayrollActions
