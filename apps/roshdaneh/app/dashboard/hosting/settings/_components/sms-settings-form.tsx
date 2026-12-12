// Source: apps/mizban/app/dashboard/settings/_components/settings-form.tsx (الگوی فرم تنظیمات)
'use client'

import { useEffect, useState } from 'react'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { STANDARD_SMS_PURPOSES, smsPurposeLabels, smsPurposeVariables } from '@/bonyad/lib/hosting/constants/sms'
import { updateSmsSettingsSchema, testSmsSchema, type UpdateSmsSettingsValues } from '@/bonyad/lib/hosting/validations/sms'
import { useSystemSettings } from '@/bonyad/hooks/use-system-settings'
import { useUpdateSmsSettings, useSendTestSms } from '@/bonyad/hooks/use-sms-settings'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

const smsProviderLabels: Record<string, string> = {
  'sms-ir': 'sms.ir',
  melipayamak: 'ملی‌پیامک',
}

type FormValues = {
  publicBaseUrl: string
  smsProvider: 'sms-ir' | 'melipayamak'
  smsApiKey: string
  smsLineNumber: string
  templates: { purpose: string; templateId: string }[]
}

export function SmsSettingsForm() {
  const { data, isLoading } = useSystemSettings()
  const updateMutation = useUpdateSmsSettings()
  const testMutation = useSendTestSms()
  const [testMobile, setTestMobile] = useState('')
  const [testPurpose, setTestPurpose] = useState('LOGIN_OTP')

  const { register, control, handleSubmit, reset, watch, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      publicBaseUrl: '',
      smsProvider: 'sms-ir',
      smsApiKey: '',
      smsLineNumber: '',
      templates: STANDARD_SMS_PURPOSES.map((purpose) => ({ purpose, templateId: '' })),
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'templates' })
  const smsProvider = watch('smsProvider')

  useEffect(() => {
    const settings = data?.data
    if (settings) {
      const templates = (settings.smsTemplates ?? {}) as Record<string, number>
      const purposes = [...new Set([...STANDARD_SMS_PURPOSES, ...Object.keys(templates)])]
      reset({
        publicBaseUrl: settings.publicBaseUrl ?? '',
        smsProvider: (settings.smsProvider as FormValues['smsProvider']) ?? 'sms-ir',
        smsApiKey: settings.smsApiKey ?? '',
        smsLineNumber: settings.smsLineNumber ?? '',
        templates: purposes.map((purpose) => ({ purpose, templateId: templates[purpose] ? String(templates[purpose]) : '' })),
      })
    }
  }, [data, reset])

  async function onSubmit(values: FormValues) {
    const smsTemplates: Record<string, number> = {}
    for (const t of values.templates) {
      if (t.purpose.trim() && t.templateId.trim() && !isNaN(Number(t.templateId))) {
        smsTemplates[t.purpose.trim()] = Number(t.templateId)
      }
    }
    const parsed = updateSmsSettingsSchema.safeParse({
      publicBaseUrl: values.publicBaseUrl,
      smsProvider: values.smsProvider,
      smsApiKey: values.smsApiKey,
      smsLineNumber: values.smsLineNumber,
      smsTemplates,
    } satisfies UpdateSmsSettingsValues)
    if (!parsed.success) return
    await updateMutation.mutateAsync(parsed.data)
  }

  async function handleTestSend() {
    const parsed = testSmsSchema.safeParse({ purpose: testPurpose, mobile: testMobile })
    if (!parsed.success) return
    await testMutation.mutateAsync(parsed.data)
  }

  if (isLoading) return <Skeleton className="h-96 w-full" />

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>آدرس عمومی و کلید سرویس پیامک</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="info">
            <AlertTitle>BR-20</AlertTitle>
            <AlertDescription>
              همه‌ی لینک‌های عمومی از publicBaseUrl ساخته می‌شوند. اگر خالی باشد، فرم‌ها فقط روی LAN/QR در دسترس‌اند و ارسال پیامکی لینک غیرفعال است.
            </AlertDescription>
          </Alert>
          <div className="space-y-1.5">
            <Label htmlFor="publicBaseUrl">آدرس عمومی (Public Base URL)</Label>
            <Input id="publicBaseUrl" dir="ltr" placeholder="https://mizban.example.ir یا http://IP:3015" {...register('publicBaseUrl')} />
            <FieldError message={errors.publicBaseUrl?.message} />
          </div>
          <div className="space-y-1.5 max-w-60">
            <Label htmlFor="smsProvider">سرویس‌دهنده‌ی پیامک</Label>
            <Controller
              control={control}
              name="smsProvider"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="smsProvider"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(smsProviderLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="smsApiKey">
                {smsProvider === 'melipayamak' ? 'نام‌کاربری:رمزعبور ملی‌پیامک' : 'کلید API سامانه پیامکی (SMS.ir)'}
              </Label>
              <Input id="smsApiKey" dir="ltr" type="password" placeholder={smsProvider === 'melipayamak' ? 'username:password' : undefined} {...register('smsApiKey')} />
              {smsProvider === 'melipayamak' && (
                <p className="text-xs text-muted-foreground">نام‌کاربری و رمزعبور پنل ملی‌پیامک را به‌شکل «نام‌کاربری:رمزعبور» وارد کنید.</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="smsLineNumber">شماره خط</Label>
              <Input id="smsLineNumber" dir="ltr" {...register('smsLineNumber')} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>قالب‌های پیامک (Verify)</CardTitle>
          </CardHeading>
          <Button type="button" variant="outline" size="sm" onClick={() => append({ purpose: '', templateId: '' })}>
            <KeenIcon icon="plus" className="me-1 text-xs" />
            افزودن ردیف
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">متن پیامک در پنل سامانه پیامکی مشتری تعریف می‌شود؛ اینجا فقط کد قالب (Template Id) نگاشت داده می‌شود.</p>
          {fields.map((field, index) => (
            <div key={field.id} className="flex items-center gap-2">
              <div className="flex-1 space-y-1.5">
                <Label>Purpose</Label>
                <Input
                  dir="ltr"
                  placeholder="مثال: SURVEY_LINK"
                  {...register(`templates.${index}.purpose`)}
                  disabled={(STANDARD_SMS_PURPOSES as readonly string[]).includes(field.purpose)}
                />
                {smsPurposeLabels[field.purpose] && <p className="text-xs text-muted-foreground">{smsPurposeLabels[field.purpose]}</p>}
      {smsPurposeVariables[field.purpose] && (
        <p className="text-xs text-muted-foreground">
          متغیرها: {smsPurposeVariables[field.purpose].map((v) => v.name).join('، ')} — در sms.ir با همین نام‌ها در
          قالب Verify تعریف کنید؛ در ملی‌پیامک به همین ترتیب ({smsPurposeVariables[field.purpose].map((v) => v.name).join('، سپس ')}) در
          پترن BaseServiceNumber قرار دهید.
        </p>
      )}
              </div>
              <div className="flex-1 space-y-1.5">
                <Label>Template Id</Label>
                <Input dir="ltr" inputMode="numeric" {...register(`templates.${index}.templateId`)} />
              </div>
              {!(STANDARD_SMS_PURPOSES as readonly string[]).includes(field.purpose) && (
                <Button type="button" variant="ghost" size="sm" className="mt-6" onClick={() => remove(index)}>
                  حذف
                </Button>
              )}
            </div>
          ))}
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" variant="primary" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>ارسال تست</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-end gap-3">
            <div className="space-y-1.5 flex-1 w-full">
              <Label>Purpose</Label>
              <Select value={testPurpose} onValueChange={setTestPurpose}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STANDARD_SMS_PURPOSES.map((p) => (
                    <SelectItem key={p} value={p}>{smsPurposeLabels[p]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 flex-1 w-full">
              <Label>موبایل</Label>
              <Input dir="ltr" placeholder="09xxxxxxxxx" value={testMobile} onChange={(e) => setTestMobile(e.target.value)} />
            </div>
            <Button type="button" variant="secondary" disabled={testMutation.isPending} onClick={handleTestSend}>
              {testMutation.isPending ? 'در حال ارسال...' : 'ارسال تست'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
