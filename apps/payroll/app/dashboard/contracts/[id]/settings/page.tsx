'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, Skeleton, Button, Badge } from '@atlas/ui'
import { useContract } from '../components/contract-context'
import { toast } from 'sonner'

const ContractSettings = () => {
  const { contract, isLoading } = useContract()
  const queryClient = useQueryClient()
  const [isUpdating, setIsUpdating] = useState(false)

  const toggleActiveMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/payroll-contracts/${contract?.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !contract?.isActive }),
      })
      if (!response.ok) throw new Error('خطا در به‌روزرسانی وضعیت')
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payroll-contract', contract?.id] })
      toast.success('وضعیت پیمان با موفقیت تغییر کرد')
    },
    onError: () => {
      toast.error('خطا در تغییر وضعیت پیمان')
    },
  })

  if (isLoading || !contract) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <h3 className="font-semibold">وضعیت پیمان</h3>
          <p className="text-sm text-muted-foreground">
            مدیریت وضعیت فعال/غیرفعال پیمان
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <div className="font-medium mb-1">وضعیت فعلی</div>
              <div className="flex items-center gap-2">
                {contract.isActive ? (
                  <Badge variant="success" appearance="light">
                    فعال
                  </Badge>
                ) : (
                  <Badge variant="secondary" appearance="light">
                    غیرفعال
                  </Badge>
                )}
                <span className="text-sm text-muted-foreground">
                  {contract.isActive
                    ? 'پیمان فعال است و پرسنل می‌توانند فیش دریافت کنند'
                    : 'پیمان غیرفعال است و پرسنل نمی‌توانند فیش دریافت کنند'}
                </span>
              </div>
            </div>
            <Button
              variant={contract.isActive ? 'destructive' : 'primary'}
              onClick={() => toggleActiveMutation.mutate()}
              disabled={toggleActiveMutation.isPending}
            >
              {toggleActiveMutation.isPending
                ? 'در حال به‌روزرسانی...'
                : contract.isActive
                ? 'غیرفعال کردن'
                : 'فعال کردن'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="font-semibold">اطلاعات پیمان</h3>
          <p className="text-sm text-muted-foreground">
            ویرایش اطلاعات اولیه پیمان
          </p>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            فرم ویرایش پیمان به زودی اضافه می‌شود
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="font-semibold text-destructive">منطقه خطرناک</h3>
          <p className="text-sm text-muted-foreground">
            عملیات‌های برگشت‌ناپذیر
          </p>
        </CardHeader>
        <CardContent>
          <div className="p-4 border border-destructive/20 rounded-lg bg-destructive/5">
            <div className="font-medium mb-2">حذف پیمان</div>
            <p className="text-sm text-muted-foreground mb-4">
              با حذف پیمان، تمام پرسنل و فیش‌های حقوقی مرتبط نیز حذف خواهند شد. این عملیات قابل بازگشت نیست.
            </p>
            <Button variant="destructive" disabled>
              حذف پیمان (به زودی)
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default ContractSettings
