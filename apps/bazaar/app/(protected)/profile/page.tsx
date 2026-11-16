'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { Card, CardHeader, CardTable } from '@atlas/ui'
import { Button, Input, Label } from '@atlas/ui'
import { toast } from 'sonner'
import { ManagerPinCard } from './components/manager-pin-card'

const schema = z
  .object({
    currentPassword: z.string().min(1, 'رمز فعلی الزامی است'),
    newPassword: z.string().min(6, 'رمز جدید حداقل ۶ کاراکتر'),
    confirmPassword: z.string().min(1, 'تکرار رمز الزامی است'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'رمز جدید و تکرار آن یکسان نیستند',
    path: ['confirmPassword'],
  })

type FormValues = z.infer<typeof schema>

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  async function onSubmit(values: FormValues) {
    setLoading(true)
    try {
      const res = await fetch('/api/profile/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: values.currentPassword, newPassword: values.newPassword }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error ?? 'خطا در تغییر رمز')
        return
      }
      toast.success('رمز عبور با موفقیت تغییر کرد')
      reset()
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>پروفایل</ToolbarTitle>
            <p className="text-sm text-muted-foreground">تغییر رمز عبور حساب شما</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <div className="max-w-sm">
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold">تغییر رمز عبور</h3>
            </CardHeader>
            <CardTable>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 px-5 py-4">
                <div className="space-y-1.5">
                  <Label htmlFor="cur-pw">رمز فعلی <span className="text-destructive">*</span></Label>
                  <Input id="cur-pw" type="password" {...register('currentPassword')} />
                  <FieldError message={errors.currentPassword?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="new-pw">رمز جدید <span className="text-destructive">*</span></Label>
                  <Input id="new-pw" type="password" {...register('newPassword')} placeholder="حداقل ۶ کاراکتر" />
                  <FieldError message={errors.newPassword?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="conf-pw">تکرار رمز جدید <span className="text-destructive">*</span></Label>
                  <Input id="conf-pw" type="password" {...register('confirmPassword')} />
                  <FieldError message={errors.confirmPassword?.message} />
                </div>
                <Button type="submit" variant="primary" className="w-full" disabled={loading}>
                  {loading ? 'در حال ذخیره...' : 'تغییر رمز'}
                </Button>
              </form>
            </CardTable>
          </Card>
          {/* فاز ۲۷ کارت ۳۰ (Q41=ب+ج، Q41-ب) — کارت دوم؛ کارت رمز حساب بالا دست‌نخورده. */}
          <div className="mt-5">
            <ManagerPinCard />
          </div>
        </div>
      </Container>
    </>
  )
}
