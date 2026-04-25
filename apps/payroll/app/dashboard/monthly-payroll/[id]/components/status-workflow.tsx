// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { KeenIcon } from '@/components/ui/keen-icon'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'

interface Props {
  monthlyPayrollId: string
  currentStatus: string
  onStatusChange: () => void
}

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'info'; next?: string }> = {
  draft: { label: 'پیش‌نویس', variant: 'warning', next: 'finalized' },
  finalized: { label: 'نهایی شده', variant: 'info', next: 'paid' },
  paid: { label: 'پرداخت شده', variant: 'success' },
}

export function StatusWorkflow({ monthlyPayrollId, currentStatus, onStatusChange }: Props) {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [targetStatus, setTargetStatus] = useState<string>('')

  const config = statusConfig[currentStatus]
  const nextStatus = config?.next

  const handleStatusChange = async () => {
    if (!targetStatus) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/monthly-payroll/${monthlyPayrollId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: targetStatus }),
      })

      if (!response.ok) throw new Error('Failed to update status')

      toast.success('وضعیت با موفقیت تغییر کرد')
      setDialogOpen(false)
      onStatusChange()
    } catch (error) {
      toast.error('خطا در تغییر وضعیت')
    } finally {
      setIsSubmitting(false)
    }
  }

  const openDialog = (status: string) => {
    setTargetStatus(status)
    setDialogOpen(true)
  }

  if (!nextStatus) return null

  return (
    <>
      <Button
        variant="primary"
        size="sm"
        onClick={() => openDialog(nextStatus)}
      >
        <KeenIcon icon="check-circle" className="me-2" />
        {nextStatus === 'finalized' && 'نهایی کردن'}
        {nextStatus === 'paid' && 'ثبت پرداخت'}
      </Button>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تایید تغییر وضعیت</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p className="text-muted-foreground">
              آیا از تغییر وضعیت از{' '}
              <Badge variant={config.variant} appearance="light" className="mx-1">
                {config.label}
              </Badge>
              به{' '}
              <Badge variant={statusConfig[targetStatus]?.variant} appearance="light" className="mx-1">
                {statusConfig[targetStatus]?.label}
              </Badge>
              اطمینان دارید؟
            </p>
            {targetStatus === 'finalized' && (
              <p className="text-sm text-warning mt-3">
                <KeenIcon icon="information-2" className="me-1" />
                پس از نهایی شدن، امکان ویرایش اطلاعات وجود نخواهد داشت.
              </p>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={isSubmitting}
            >
              لغو
            </Button>
            <Button
              variant="primary"
              onClick={handleStatusChange}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <KeenIcon icon="loading" className="animate-spin me-2" />
                  در حال ذخیره...
                </>
              ) : (
                'تایید'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
