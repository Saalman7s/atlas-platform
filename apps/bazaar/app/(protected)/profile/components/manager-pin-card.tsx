// فاز ۲۷ کارت ۳۰ (Q41=ب+ج، Q41-ب): کارت دوم صفحهٔ پروفایل — تعیین/تغییر/حذف «کد عبور
// مدیریت». این کارت فقط وقتی canSetPin && featureTracing رندر می‌شود (Q35/Q37=الف) —
// در غیر این صورت هیچ ردی از این امکان در DOM نیست، نه فقط مخفی با CSS.
'use client'

import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button, Card, CardHeader, CardTable, Input, Label, RadioGroup, RadioGroupItem } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { apiFetch, jsonBody } from '@/lib/api-fetch'

interface ManagerPinInfo {
  hasPin: boolean
  pinLength: 4 | 6 | null
  managerPinSetAt: string | null
  featureTracing: boolean
  canSetPin: boolean
}

const MANAGER_PIN_KEY = ['bazaar-manager-pin'] as const

const setPinSchema = z
  .object({
    pinLength: z.enum(['4', '6']),
    pin: z.string().min(1, 'کد عبور الزامی است'),
    confirmPin: z.string().min(1, 'تکرار کد عبور الزامی است'),
    currentPassword: z.string().min(1, 'رمز فعلی الزامی است'),
  })
  .refine((d) => d.pin === d.confirmPin, {
    message: 'کد عبور و تکرار آن یکسان نیستند',
    path: ['confirmPin'],
  })

type SetPinValues = z.infer<typeof setPinSchema>

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function ManagerPinCard() {
  const { data, isLoading } = useQuery({
    queryKey: MANAGER_PIN_KEY,
    queryFn: () => apiFetch<ManagerPinInfo>('/api/profile/manager-pin'),
  })

  // بدون بار اول هنوز معلوم نیست canSetPin/featureTracing چیست — تا جواب نرسیده هیچ
  // ردی رندر نمی‌شود، نه حتی یک اسکلتون که وجود امکان را لو بدهد.
  if (isLoading || !data || !data.canSetPin || !data.featureTracing) return null

  return <ManagerPinCardBody info={data} />
}

function ManagerPinCardBody({ info }: { info: ManagerPinInfo }) {
  const qc = useQueryClient()
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)

  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<SetPinValues>({
    resolver: zodResolver(setPinSchema),
    defaultValues: { pinLength: '4', pin: '', confirmPin: '', currentPassword: '' },
  })

  const setPinMutation = useMutation({
    mutationFn: (values: SetPinValues) =>
      apiFetch<{ success: true }>(
        '/api/profile/manager-pin',
        jsonBody('PUT', { currentPassword: values.currentPassword, pin: values.pin, pinLength: Number(values.pinLength) }),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MANAGER_PIN_KEY })
      toast.success('کد عبور مدیریت ذخیره شد')
      reset()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const deleteMutation = useMutation({
    mutationFn: (currentPassword: string) =>
      apiFetch<{ success: true }>('/api/profile/manager-pin', jsonBody('DELETE', { currentPassword })),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MANAGER_PIN_KEY })
      toast.success('کد عبور مدیریت حذف شد')
      setDeletePassword('')
      setDeleting(false)
    },
    onError: (err: Error) => toast.error(err.message),
  })

  return (
    <Card>
      <CardHeader>
        <h3 className="text-sm font-semibold">کد عبور مدیریت</h3>
      </CardHeader>
      <CardTable>
        <div className="px-5 py-4 space-y-4">
          <p className="text-sm text-muted-foreground">
            {info.hasPin ? `تعیین‌شده در ${toJalali(info.managerPinSetAt)}` : 'تعیین نشده'}
          </p>

          <form onSubmit={handleSubmit((v) => setPinMutation.mutate(v))} className="space-y-4">
            <div className="space-y-1.5">
              <Label>طول کد عبور</Label>
              <Controller
                control={control}
                name="pinLength"
                render={({ field }) => (
                  <RadioGroup value={field.value} onValueChange={field.onChange} className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <RadioGroupItem value="4" id="pin-len-4" />
                      <Label htmlFor="pin-len-4" className="cursor-pointer font-normal">۴ رقمی</Label>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <RadioGroupItem value="6" id="pin-len-6" />
                      <Label htmlFor="pin-len-6" className="cursor-pointer font-normal">۶ رقمی</Label>
                    </div>
                  </RadioGroup>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mp-pin">کد عبور <span className="text-destructive">*</span></Label>
              <Input id="mp-pin" type="password" inputMode="numeric" autoComplete="off" dir="ltr" {...register('pin')} />
              <FieldError message={errors.pin?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mp-confirm-pin">تکرار کد عبور <span className="text-destructive">*</span></Label>
              <Input id="mp-confirm-pin" type="password" inputMode="numeric" autoComplete="off" dir="ltr" {...register('confirmPin')} />
              <FieldError message={errors.confirmPin?.message} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mp-cur-pw">رمز حساب <span className="text-destructive">*</span></Label>
              <Input id="mp-cur-pw" type="password" autoComplete="off" {...register('currentPassword')} />
              <FieldError message={errors.currentPassword?.message} />
            </div>

            <Button type="submit" variant="primary" className="w-full" disabled={setPinMutation.isPending}>
              {setPinMutation.isPending ? 'در حال ذخیره...' : info.hasPin ? 'تغییر کد عبور' : 'تعیین کد عبور'}
            </Button>
          </form>

          {info.hasPin && (
            <div className="border-t pt-4 space-y-2">
              {!deleting ? (
                <Button type="button" variant="destructive" onClick={() => setDeleting(true)}>
                  حذف کد عبور مدیریت
                </Button>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="mp-del-pw">رمز حساب برای تأیید حذف</Label>
                  <Input
                    id="mp-del-pw"
                    type="password"
                    autoComplete="off"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={deleteMutation.isPending || deletePassword.length === 0}
                      onClick={() => deleteMutation.mutate(deletePassword)}
                    >
                      تأیید حذف
                    </Button>
                    <Button type="button" variant="outline" onClick={() => { setDeleting(false); setDeletePassword('') }}>
                      انصراف
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </CardTable>
    </Card>
  )
}
