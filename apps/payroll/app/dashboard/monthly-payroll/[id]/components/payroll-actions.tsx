// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/components/user-danger-zone.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
  Button, Badge, Skeleton,
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Label,
} from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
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
    description: 'با نهایی کردن، امکان ویرایش فیش‌های حقوقی وجود نخواهد داشت.',
  },
  finalized: {
    next: 'paid',
    label: 'ثبت پرداخت',
    description: 'با ثبت پرداخت، این حقوق به عنوان پرداخت شده ثبت می‌شود.',
  },
}

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
]

const currentJalaliYear = 1404
const yearOptions = Array.from({ length: 10 }, (_, i) => currentJalaliYear - 4 + i)

const PayrollActions = ({ payroll, isLoading }: PayrollActionsProps) => {
  const router = useRouter()
  const [statusLoading, setStatusLoading] = useState(false)
  const [uploadSheetOpen, setUploadSheetOpen] = useState(false)
  const [importSheetOpen, setImportSheetOpen] = useState(false)

  // Delete month dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)

  // Revert to draft dialog
  const [revertDialogOpen, setRevertDialogOpen] = useState(false)
  const [revertLoading, setRevertLoading] = useState(false)

  // Edit month/year dialog
  const [editMonthDialogOpen, setEditMonthDialogOpen] = useState(false)
  const [editMonth, setEditMonth] = useState<string>('')
  const [editYear, setEditYear] = useState<string>('')
  const [editMonthLoading, setEditMonthLoading] = useState(false)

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
  const isDraft = payroll.status === 'draft'

  async function handleStatusChange(nextStatus: string) {
    setStatusLoading(true)
    try {
      const response = await fetch(`/api/monthly-payroll/${payroll!.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      if (!response.ok) throw new Error('خطا در تغییر وضعیت')
      toast.success('وضعیت با موفقیت تغییر کرد')
      window.location.reload()
    } catch {
      toast.error('خطا در تغییر وضعیت')
      setStatusLoading(false)
    }
  }

  async function handleRevertToDraft() {
    setRevertLoading(true)
    try {
      const response = await fetch(`/api/monthly-payroll/${payroll!.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'draft' }),
      })
      if (!response.ok) throw new Error()
      toast.success('وضعیت به پیش‌نویس برگشت')
      setRevertDialogOpen(false)
      window.location.reload()
    } catch {
      toast.error('خطا در تغییر وضعیت')
    } finally {
      setRevertLoading(false)
    }
  }

  async function handleDeletePayroll() {
    setDeleteLoading(true)
    try {
      const response = await fetch(`/api/monthly-payroll/${payroll!.id}`, { method: 'DELETE' })
      if (!response.ok) {
        const json = await response.json()
        toast.error(json.error || 'خطا در حذف')
        return
      }
      toast.success('حقوق ماهانه با موفقیت حذف شد')
      router.push('/dashboard/monthly-payroll')
    } catch {
      toast.error('خطای شبکه')
    } finally {
      setDeleteLoading(false)
      setDeleteDialogOpen(false)
    }
  }

  async function handleEditMonth() {
    if (!editMonth || !editYear) {
      toast.error('لطفاً ماه و سال را انتخاب کنید')
      return
    }
    setEditMonthLoading(true)
    try {
      const response = await fetch(`/api/monthly-payroll/${payroll!.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month: Number(editMonth), year: Number(editYear) }),
      })
      const json = await response.json()
      if (!response.ok) {
        toast.error(json.error || 'خطا در ویرایش ماه')
        return
      }
      toast.success('ماه و سال با موفقیت ویرایش شد')
      setEditMonthDialogOpen(false)
      window.location.reload()
    } catch {
      toast.error('خطای شبکه')
    } finally {
      setEditMonthLoading(false)
    }
  }

  function handleExport() {
    window.location.href = `/api/monthly-payroll/${payroll!.id}/export`
  }

  function openEditMonthDialog() {
    setEditMonth(String(payroll!.month))
    setEditYear(String(payroll!.year))
    setEditMonthDialogOpen(true)
  }

  return (
    <div className="space-y-5">
      {/* Status card */}
      <Card>
        <CardHeader>
          <CardTitle>وضعیت حقوق</CardTitle>
          <CardDescription>وضعیت فعلی و عملیات‌های قابل انجام</CardDescription>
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
            <p className="text-sm text-muted-foreground">{transition.description}</p>
          )}

          {/* Revert to draft — only for finalized/paid */}
          {!isDraft && (
            <div className="flex items-center justify-between p-4 border border-border rounded-lg">
              <div>
                <p className="font-medium mb-1">برگشت به پیش‌نویس</p>
                <p className="text-sm text-muted-foreground">
                  وضعیت را به پیش‌نویس برگردانید تا امکان ویرایش فراهم شود.
                </p>
              </div>
              <Button variant="outline" onClick={() => setRevertDialogOpen(true)}>
                <KeenIcon icon="arrow-left" className="me-2" />
                برگشت به پیش‌نویس
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions card */}
      <Card>
        <CardHeader>
          <CardTitle>عملیات</CardTitle>
          <CardDescription>عملیات‌های قابل انجام روی این حقوق ماهانه</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <p className="font-medium mb-1">بارگذاری مجدد اکسل</p>
              <p className="text-sm text-muted-foreground">
                {isImageMethod
                  ? 'این دوره با تصویر ایجاد شده، نمی‌توان اکسل اضافه کرد'
                  : 'بارگذاری مجدد فایل اکسل حقوق و دستمزد'}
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
                  : 'آپلود تصاویر فیش حقوقی برای تمام پرسنل'}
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
                  : 'دانلود اطلاعات حقوق در قالب فایل Excel'}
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

          {/* Edit month/year — only for draft */}
          {isDraft && (
            <div className="flex items-center justify-between p-4 border border-border rounded-lg">
              <div>
                <p className="font-medium mb-1">ویرایش ماه و سال</p>
                <p className="text-sm text-muted-foreground">
                  تغییر ماه یا سال شمسی این دوره حقوقی
                </p>
              </div>
              <Button variant="outline" onClick={openEditMonthDialog}>
                <KeenIcon icon="pencil" className="me-2" />
                ویرایش ماه
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Danger zone — delete */}
      {isDraft && (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-destructive">منطقه خطر</CardTitle>
            <CardDescription>عملیات برگشت‌ناپذیر</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 border border-destructive/30 rounded-lg bg-destructive/5">
              <div>
                <p className="font-medium mb-1">حذف کل این دوره حقوقی</p>
                <p className="text-sm text-muted-foreground">
                  تمام فیش‌های این ماه حذف می‌شوند. این عمل قابل بازگشت نیست.
                </p>
              </div>
              <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)}>
                <KeenIcon icon="trash" className="me-2" />
                حذف دوره
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sheets */}
      <BulkImageUploadSheet
        open={uploadSheetOpen}
        onOpenChange={setUploadSheetOpen}
        monthlyPayrollId={payroll.id}
        onSuccess={() => router.refresh()}
      />
      <ImportPayrollSheet
        open={importSheetOpen}
        onOpenChange={setImportSheetOpen}
      />

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>حذف دوره حقوقی</DialogTitle>
            <DialogDescription>
              آیا مطمئن هستید که می‌خواهید تمام فیش‌های {monthNames[(payroll.month ?? 1) - 1]} {payroll.year} را حذف کنید؟
              این عمل برگشت‌ناپذیر است.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              انصراف
            </Button>
            <Button variant="destructive" onClick={handleDeletePayroll} disabled={deleteLoading}>
              {deleteLoading ? <KeenIcon icon="loading" className="size-4 animate-spin me-2" /> : null}
              بله، حذف کن
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revert to draft dialog */}
      <Dialog open={revertDialogOpen} onOpenChange={setRevertDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>برگشت به پیش‌نویس</DialogTitle>
            <DialogDescription>
              وضعیت این دوره حقوقی به «پیش‌نویس» برمی‌گردد و امکان ویرایش فراهم می‌شود.
              آیا اطمینان دارید؟
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevertDialogOpen(false)}>
              انصراف
            </Button>
            <Button onClick={handleRevertToDraft} disabled={revertLoading}>
              {revertLoading ? <KeenIcon icon="loading" className="size-4 animate-spin me-2" /> : null}
              بله، برگشت به پیش‌نویس
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit month/year dialog */}
      <Dialog open={editMonthDialogOpen} onOpenChange={setEditMonthDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>ویرایش ماه و سال</DialogTitle>
            <DialogDescription>
              ماه و سال شمسی این دوره حقوقی را اصلاح کنید.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="space-y-1.5">
              <Label>سال</Label>
              <Select value={editYear} onValueChange={setEditYear}>
                <SelectTrigger>
                  <SelectValue placeholder="سال..." />
                </SelectTrigger>
                <SelectContent>
                  {yearOptions.map((y) => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>ماه</Label>
              <Select value={editMonth} onValueChange={setEditMonth}>
                <SelectTrigger>
                  <SelectValue placeholder="ماه..." />
                </SelectTrigger>
                <SelectContent>
                  {monthNames.map((name, i) => (
                    <SelectItem key={i + 1} value={String(i + 1)}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditMonthDialogOpen(false)}>
              انصراف
            </Button>
            <Button onClick={handleEditMonth} disabled={editMonthLoading}>
              {editMonthLoading ? <KeenIcon icon="loading" className="size-4 animate-spin me-2" /> : null}
              ذخیره
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default PayrollActions
