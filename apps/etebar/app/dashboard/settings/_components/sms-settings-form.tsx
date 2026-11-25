// sms-settings-form.tsx — ETB-M28 کارت ۰۵
// کپی از apps/mizban/app/dashboard/settings/_components/sms-settings-form.tsx؛ تفاوت‌ها:
//   - بدون publicBaseUrl (شرکت تک‌شرکتی است)
//   - API key فیلد write-only: هرگز مقدار سرور bind نمی‌شود، placeholder = apiKeyMasked
//   - Badge برای وضعیت کلید، نمایش منبع جاری هر تنظیم (پنل / متغیر محیطی)
//   - devMode Switch با راهنمای متنی
//   - data-testid برای کارت ۰۹ (browser test)
'use client'

import { useEffect, useState } from 'react'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Switch } from '@atlas/ui'
import { Card, CardContent, CardFooter, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { STANDARD_SMS_PURPOSES, smsPurposeLabels, smsPurposeVariables, SMS_PURPOSE_ENV_TEMPLATE_KEYS } from '@/lib/constants/sms'
import { updateSmsSettingsSchema, testSmsSchema } from '@/lib/validations/sms'
import type { UpdateSmsSettingsValues } from '@/lib/validations/sms'
import { useSmsSettings, useUpdateSmsSettings, useSendTestSms } from '@/hooks/use-sms-settings'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

/** نمایش منبع جاری یک تنظیم: پنل یا متغیر محیطی */
function SourceBadge({ fromPanel }: { fromPanel: boolean }) {
  return fromPanel ? (
    <Badge variant="success" className="text-xs">پنل</Badge>
  ) : (
    <Badge variant="warning" className="text-xs">متغیر محیطی</Badge>
  )
}

const smsProviderLabels: Record<string, string> = {
  'sms-ir': 'sms.ir',
  melipayamak: 'ملی‌پیامک',
}

type FormValues = {
  provider: 'sms-ir' | 'melipayamak'
  /** کلید جدید — خالی یعنی «کلید قبلی را دست نزن» */
  apiKey: string
  lineNumber: string
  templates: { purpose: string; templateId: string }[]
  devMode: boolean
}

export function SmsSettingsForm() {
  const { data: serverData, isLoading } = useSmsSettings()
  const updateMutation = useUpdateSmsSettings()
  const testMutation = useSendTestSms()
  const [testMobile, setTestMobile] = useState('')
  const [testPurpose, setTestPurpose] = useState('LOGIN_OTP')

  const { register, control, handleSubmit, reset, watch, formState: { errors } } = useForm<FormValues>({
    defaultValues: {
      provider: 'sms-ir',
      apiKey: '',
      lineNumber: '',
      templates: STANDARD_SMS_PURPOSES.map((purpose) => ({ purpose, templateId: '' })),
      devMode: true,
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'templates' })
  const provider = watch('provider')

  useEffect(() => {
    if (!serverData) return
    const dbTemplates = serverData.templates ?? {}
    const purposes = [...new Set([...STANDARD_SMS_PURPOSES, ...Object.keys(dbTemplates)])]
    reset({
      provider: (serverData.provider as FormValues['provider']) ?? 'sms-ir',
      // ⚠️ هرگز apiKey را از سرور bind نکن — فیلد write-only است
      apiKey: '',
      lineNumber: serverData.lineNumber ?? '',
      templates: purposes.map((purpose) => ({
        purpose,
        templateId: dbTemplates[purpose] ? String(dbTemplates[purpose]) : '',
      })),
      devMode: serverData.devMode ?? true,
    })
  }, [serverData, reset])

  async function onSubmit(values: FormValues) {
    const templates: Record<string, number> = {}
    for (const t of values.templates) {
      const tid = t.templateId.trim()
      if (t.purpose.trim() && tid && !isNaN(Number(tid)) && Number(tid) > 0) {
        templates[t.purpose.trim()] = Number(tid)
      }
    }
    const payload: UpdateSmsSettingsValues = {
      provider: values.provider,
      lineNumber: values.lineNumber.trim() || undefined,
      templates,
      devMode: values.devMode,
      ...(values.apiKey.trim() ? { apiKey: values.apiKey.trim() } : {}),
    }
    const parsed = updateSmsSettingsSchema.safeParse(payload)
    if (!parsed.success) return
    await updateMutation.mutateAsync(parsed.data)
  }

  async function handleTestSend() {
    const parsed = testSmsSchema.safeParse({ purpose: testPurpose, mobile: testMobile })
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message ?? 'داده نامعتبر'
      return void (await import('sonner').then(({ toast }) => toast.error(msg)))
    }
    await testMutation.mutateAsync(parsed.data)
  }

  if (isLoading) return <Skeleton className="h-96 w-full" />

  const apiKeySource = serverData?.apiKeySet ? 'panel' : 'env'
  const devModeSource = serverData?.devMode !== null && serverData?.devMode !== undefined ? 'panel' : 'env'

  return (
    <form data-testid="sms-settings-form" onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* کارت ۱: سرویس‌دهنده و کلید */}
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>سرویس‌دهنده و کلید API پیامک</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5 max-w-60">
            <Label htmlFor="smsProvider">سرویس‌دهنده‌ی پیامک</Label>
            <Controller
              control={control}
              name="provider"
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

          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Label htmlFor="smsApiKey">
                {provider === 'melipayamak' ? 'نام‌کاربری:رمزعبور ملی‌پیامک' : 'کلید API سامانه پیامکی (SMS.ir)'}
              </Label>
              {/* نمایش وضعیت کلید بدون نشان دادن مقدار */}
              <Badge variant={serverData?.apiKeySet ? 'success' : 'warning'} className="text-xs">
                {serverData?.apiKeySet ? 'کلید ثبت شده است' : 'کلید ثبت نشده'}
              </Badge>
              <SourceBadge fromPanel={apiKeySource === 'panel'} />
            </div>
            <Input
              id="smsApiKey"
              data-testid="sms-api-key-input"
              dir="ltr"
              type="password"
              autoComplete="off"
              placeholder={
                serverData?.apiKeyMasked
                  ? serverData.apiKeyMasked
                  : provider === 'melipayamak'
                    ? 'username:password'
                    : 'کلید API جدید (خالی = بدون تغییر)'
              }
              {...register('apiKey')}
            />
            <p className="text-xs text-muted-foreground">
              {serverData?.apiKeySet
                ? 'برای تغییر کلید، مقدار جدید را وارد کنید. خالی گذاشتن، کلید ذخیره‌شده را دست‌نخورده نگه می‌دارد.'
                : 'کلیدی ذخیره نشده — در صورت خالی گذاشتن، از متغیر محیطی استفاده می‌شود.'}
            </p>
            {provider === 'melipayamak' && (
              <p className="text-xs text-muted-foreground">نام‌کاربری و رمزعبور پنل ملی‌پیامک را به‌شکل «نام‌کاربری:رمزعبور» وارد کنید.</p>
            )}
            <FieldError message={errors.apiKey?.message} />
          </div>

          <div className="space-y-1.5 max-w-60">
            <Label htmlFor="smsLineNumber">شماره خط</Label>
            <Input id="smsLineNumber" dir="ltr" {...register('lineNumber')} />
            <FieldError message={errors.lineNumber?.message} />
          </div>

          {/* devMode */}
          <div className="flex items-start gap-3">
            <Controller
              control={control}
              name="devMode"
              render={({ field }) => (
                <Switch
                  id="smsDevMode"
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Label htmlFor="smsDevMode" className="cursor-pointer">حالت توسعه (dev mode)</Label>
                <SourceBadge fromPanel={devModeSource === 'panel'} />
              </div>
              <p className="text-xs text-muted-foreground">
                در حالت توسعه، پیامک واقعی ارسال نمی‌شود و در کنسول سرور لاگ می‌شود.
                خالی = پیروی از متغیر محیطی <code className="font-mono">ETEBAR_SMS_DEV_MODE</code>.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* کارت ۲: قالب‌های پیامک */}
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
          <p className="text-xs text-muted-foreground">
            متن پیامک در پنل سامانه پیامکی تعریف می‌شود؛ اینجا فقط کد قالب (Template Id) نگاشت داده می‌شود.
            ستون «منبع» نشان می‌دهد کدام منبع در ارسال‌های جاری فعال است.
          </p>
          {fields.map((field, index) => {
            const dbValue = serverData?.templates?.[field.purpose]
            const hasEnvFallback = !!SMS_PURPOSE_ENV_TEMPLATE_KEYS[field.purpose]
            const templateFromPanel = typeof dbValue === 'number' && dbValue > 0
            const templateSource = templateFromPanel ? 'panel' : (hasEnvFallback ? 'env' : 'none')
            const isStandard = (STANDARD_SMS_PURPOSES as readonly string[]).includes(field.purpose)
            return (
              <div key={field.id} className="flex items-start gap-2">
                <div className="flex-1 space-y-1.5">
                  <Label>Purpose</Label>
                  <Input
                    dir="ltr"
                    placeholder="مثال: CAMPAIGN_CUSTOM"
                    {...register(`templates.${index}.purpose`)}
                    disabled={isStandard}
                  />
                  {smsPurposeLabels[field.purpose] && (
                    <p className="text-xs text-muted-foreground">{smsPurposeLabels[field.purpose]}</p>
                  )}
                  {smsPurposeVariables[field.purpose]?.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      متغیرها: {smsPurposeVariables[field.purpose].map((v) => v.name).join('، ')}
                    </p>
                  )}
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label>Template Id</Label>
                  <Input dir="ltr" inputMode="numeric" {...register(`templates.${index}.templateId`)} />
                  {templateSource !== 'none' && (
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-xs text-muted-foreground">منبع جاری:</span>
                      <SourceBadge fromPanel={templateSource === 'panel'} />
                    </div>
                  )}
                </div>
                {!isStandard && (
                  <Button type="button" variant="ghost" size="sm" className="mt-6" onClick={() => remove(index)}>
                    حذف
                  </Button>
                )}
              </div>
            )
          })}
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" variant="primary" disabled={updateMutation.isPending}>
            {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
          </Button>
        </CardFooter>
      </Card>

      {/* کارت ۳: ارسال تست */}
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
              <Input
                dir="ltr"
                placeholder="09xxxxxxxxx"
                value={testMobile}
                onChange={(e) => setTestMobile(e.target.value)}
              />
            </div>
            <Button
              type="button"
              data-testid="sms-test-send"
              variant="secondary"
              disabled={testMutation.isPending}
              onClick={handleTestSend}
            >
              {testMutation.isPending ? 'در حال ارسال...' : 'ارسال تست'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  )
}
