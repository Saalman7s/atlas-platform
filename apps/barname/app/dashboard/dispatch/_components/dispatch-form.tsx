// Source: apps/etebar/app/dashboard/suppliers/_components/supplier-form.tsx — plain CRUD on DispatchTrip
'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRouter } from 'next/navigation'
import { useQueryClient, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { dispatchFormSchema, type DispatchFormValues } from './dispatch-schema'

interface DispatchFormProps {
  initialData?: Partial<DispatchFormValues> & { id?: string }
}

export function DispatchForm({ initialData }: DispatchFormProps) {
  const router = useRouter()
  const qc = useQueryClient()
  const isEdit = !!initialData?.id

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<DispatchFormValues>({
    resolver: zodResolver(dispatchFormSchema) as any,
    defaultValues: {
      vehicle: initialData?.vehicle ?? '',
      driverName: initialData?.driverName ?? '',
      tripDate: initialData?.tripDate ?? '',
    },
  })

  const createMutation = useMutation({
    mutationFn: async (values: DispatchFormValues) => {
      const res = await fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'خطا در ثبت')
      return data
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dispatch-trips'] })
      toast.success('اعزام ثبت شد')
      router.push('/dashboard/dispatch')
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const onSubmit = async (values: DispatchFormValues) => {
    await createMutation.mutateAsync(values)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="card p-6">
        <h3 className="font-semibold mb-5 flex items-center gap-2">
          <KeenIcon icon="truck" className="text-primary" />
          اطلاعات اعزام
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="vehicle" className="required">مشخصات خودرو</Label>
            <Input
              id="vehicle"
              {...register('vehicle')}
              placeholder="مثال: کامیون ایران‌خودرو — الف ۱۲۳ ب ۴۵"
              className="mt-1"
            />
            {errors.vehicle && <p className="text-destructive text-xs mt-1">{errors.vehicle.message}</p>}
          </div>
          <div>
            <Label htmlFor="driverName" className="required">نام راننده</Label>
            <Input
              id="driverName"
              {...register('driverName')}
              placeholder="نام و نام خانوادگی راننده"
              className="mt-1"
            />
            {errors.driverName && <p className="text-destructive text-xs mt-1">{errors.driverName.message}</p>}
          </div>
          <div>
            <Label htmlFor="tripDate" className="required">تاریخ اعزام (شمسی)</Label>
            <Input
              id="tripDate"
              {...register('tripDate')}
              placeholder="مثال: ۱۴۰۴-۰۱-۱۵"
              className="mt-1"
              dir="ltr"
            />
            {errors.tripDate && <p className="text-destructive text-xs mt-1">{errors.tripDate.message}</p>}
          </div>
        </div>
      </div>

      <div className="flex gap-3 justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push('/dashboard/dispatch')}
          disabled={isSubmitting}
        >
          انصراف
        </Button>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin me-2" />
              در حال ثبت...
            </>
          ) : (
            <>
              <KeenIcon icon="check" className="me-1" />
              ثبت اعزام
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
