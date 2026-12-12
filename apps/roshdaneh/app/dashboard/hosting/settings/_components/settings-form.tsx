// Source: apps/etebar/app/dashboard/settings/_components/general-settings-form.tsx
'use client'

import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Switch, SwitchWrapper } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { venueTypeLabels } from '@/bonyad/lib/hosting/constants/tenant'
import { updateSettingsSchema, type UpdateSettingsValues } from '@/bonyad/lib/hosting/validations/settings'
import { useSystemSettings, useUpdateSystemSettings } from '@/bonyad/hooks/use-system-settings'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

export function SettingsForm() {
  const { data, isLoading } = useSystemSettings()
  const updateMutation = useUpdateSystemSettings()

  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<UpdateSettingsValues>({
    resolver: zodResolver(updateSettingsSchema),
    defaultValues: {
      venueName: '',
      venueType: 'MOSQUE',
      logoUrl: '',
      defaultCardStart: 100,
      defaultCardCount: 500,
      defaultKhademCardStart: 1000,
      defaultKhademCardCount: 200,
      maleCapacity: null,
      femaleCapacity: null,
      requireMobile: true,
      enableDeposits: true,
      enableCharity: false,
      enableCameraScan: false,
      defaultBreakfastStart: '06:00',
      defaultBreakfastEnd: '08:00',
      defaultLunchStart: '12:00',
      defaultLunchEnd: '14:00',
      defaultDinnerStart: '19:00',
      defaultDinnerEnd: '21:00',
    },
  })

  useEffect(() => {
    const settings = data?.data
    if (settings) {
      reset({
        venueName: settings.venueName,
        venueType: settings.tenant.venueType,
        logoUrl: settings.logoUrl ?? '',
        defaultCardStart: settings.defaultCardStart,
        defaultCardCount: settings.defaultCardCount,
        defaultKhademCardStart: settings.defaultKhademCardStart,
        defaultKhademCardCount: settings.defaultKhademCardCount,
        maleCapacity: settings.maleCapacity ?? null,
        femaleCapacity: settings.femaleCapacity ?? null,
        requireMobile: settings.requireMobile,
        enableDeposits: settings.enableDeposits,
        enableCharity: settings.enableCharity,
        enableCameraScan: settings.enableCameraScan,
        defaultBreakfastStart: settings.defaultBreakfastStart,
        defaultBreakfastEnd: settings.defaultBreakfastEnd,
        defaultLunchStart: settings.defaultLunchStart,
        defaultLunchEnd: settings.defaultLunchEnd,
        defaultDinnerStart: settings.defaultDinnerStart,
        defaultDinnerEnd: settings.defaultDinnerEnd,
      })
    }
  }, [data, reset])

  async function onSubmit(values: UpdateSettingsValues) {
    await updateMutation.mutateAsync(values)
  }

  if (isLoading) return <Skeleton className="h-96 w-full" />

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>اطلاعات مجموعه</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="venueName">نام مجموعه <span className="text-destructive">*</span></Label>
              <Input id="venueName" {...register('venueName')} placeholder="مثال: مسجد نمونه" />
              <FieldError message={errors.venueName?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="venueType">نوع مجموعه <span className="text-destructive">*</span></Label>
              <Controller
                control={control}
                name="venueType"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="venueType">
                      <SelectValue placeholder="انتخاب کنید" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(venueTypeLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError message={errors.venueType?.message} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="logoUrl">آدرس لوگو</Label>
            <Input id="logoUrl" {...register('logoUrl')} placeholder="https://..." />
            <FieldError message={errors.logoUrl?.message} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>بازه‌ی پیش‌فرض کارت تردد</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="defaultCardStart">شماره شروع کارت <span className="text-destructive">*</span></Label>
              <Input id="defaultCardStart" type="number" min={1} {...register('defaultCardStart', { valueAsNumber: true })} />
              <FieldError message={errors.defaultCardStart?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="defaultCardCount">تعداد کارت <span className="text-destructive">*</span></Label>
              <Input id="defaultCardCount" type="number" min={1} {...register('defaultCardCount', { valueAsNumber: true })} />
              <FieldError message={errors.defaultCardCount?.message} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">این بازه فقط پیش‌فرض دوره‌های جدید است؛ هر دوره می‌تواند بازه‌ی خودش را داشته باشد.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>بازه‌ی پیش‌فرض کارت خادم</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="defaultKhademCardStart">شماره شروع کارت خادم <span className="text-destructive">*</span></Label>
              <Input id="defaultKhademCardStart" type="number" min={1} {...register('defaultKhademCardStart', { valueAsNumber: true })} />
              <FieldError message={errors.defaultKhademCardStart?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="defaultKhademCardCount">تعداد کارت خادم <span className="text-destructive">*</span></Label>
              <Input id="defaultKhademCardCount" type="number" min={1} {...register('defaultKhademCardCount', { valueAsNumber: true })} />
              <FieldError message={errors.defaultKhademCardCount?.message} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">این بازه کاملاً جدا از بازه‌ی کارت میهمانان است تا شماره‌ها با هم تداخل نکنند.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>ظرفیت مکان</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="maleCapacity">ظرفیت آقایان</Label>
              <Input
                id="maleCapacity"
                type="number"
                min={1}
                placeholder="بدون سقف"
                {...register('maleCapacity', { setValueAs: (v) => (v === '' ? null : Number(v)) })}
              />
              <FieldError message={errors.maleCapacity?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="femaleCapacity">ظرفیت خانم‌ها</Label>
              <Input
                id="femaleCapacity"
                type="number"
                min={1}
                placeholder="بدون سقف"
                {...register('femaleCapacity', { setValueAs: (v) => (v === '' ? null : Number(v)) })}
              />
              <FieldError message={errors.femaleCapacity?.message} />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            این ظرفیت برای همه‌ی دوره‌ها اعمال می‌شود؛ خالی‌گذاشتن به‌معنای بدون سقف است. هنگام تکمیل ظرفیت، ثبت‌نامِ جنسیتِ مربوطه مسدود می‌شود.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>بازه‌ی پیش‌فرض وعده‌های غذایی</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>صبحانه</Label>
              <div className="flex items-center gap-2">
                <Input type="time" {...register('defaultBreakfastStart')} />
                <span className="text-muted-foreground text-xs">تا</span>
                <Input type="time" {...register('defaultBreakfastEnd')} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>ناهار</Label>
              <div className="flex items-center gap-2">
                <Input type="time" {...register('defaultLunchStart')} />
                <span className="text-muted-foreground text-xs">تا</span>
                <Input type="time" {...register('defaultLunchEnd')} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>شام</Label>
              <div className="flex items-center gap-2">
                <Input type="time" {...register('defaultDinnerStart')} />
                <span className="text-muted-foreground text-xs">تا</span>
                <Input type="time" {...register('defaultDinnerEnd')} />
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">این بازه فقط پیش‌فرض دوره‌های جدید است؛ هر دوره می‌تواند بازه‌ی خودش را داشته باشد.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>ماژول‌ها و الزامات</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="requireMobile">الزام موبایل سرپرست</Label>
              <p className="text-xs text-muted-foreground">در فرم پذیرش، فیلد موبایل سرپرست الزامی باشد</p>
            </div>
            <Controller
              control={control}
              name="requireMobile"
              render={({ field }) => (
                <SwitchWrapper>
                  <Switch id="requireMobile" checked={field.value} onCheckedChange={field.onChange} />
                </SwitchWrapper>
              )}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="enableDeposits">فعال‌سازی امانات</Label>
              <p className="text-xs text-muted-foreground">ماژول ثبت و بازگشت امانات در منو نمایش داده شود</p>
            </div>
            <Controller
              control={control}
              name="enableDeposits"
              render={({ field }) => (
                <SwitchWrapper>
                  <Switch id="enableDeposits" checked={field.value} onCheckedChange={field.onChange} />
                </SwitchWrapper>
              )}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="enableCharity">فعال‌سازی خیرات</Label>
              <p className="text-xs text-muted-foreground">ماژول امانت اقلام خیرین در منو نمایش داده شود</p>
            </div>
            <Controller
              control={control}
              name="enableCharity"
              render={({ field }) => (
                <SwitchWrapper>
                  <Switch id="enableCharity" checked={field.value} onCheckedChange={field.onChange} />
                </SwitchWrapper>
              )}
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="enableCameraScan">فعال‌سازی اسکن با دوربین</Label>
              <p className="text-xs text-muted-foreground">امکان خواندن بارکد با دوربین موبایل به‌جای بارکدخوان</p>
            </div>
            <Controller
              control={control}
              name="enableCameraScan"
              render={({ field }) => (
                <SwitchWrapper>
                  <Switch id="enableCameraScan" checked={field.value} onCheckedChange={field.onChange} />
                </SwitchWrapper>
              )}
            />
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" variant="primary" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}
