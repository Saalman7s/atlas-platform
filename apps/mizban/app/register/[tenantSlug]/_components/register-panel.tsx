// Source: apps/mizban/app/dashboard/reception/_components/{reception-panel,supervisor-form,member-form}.tsx (آداپته برای فرم عمومی بدون auth)
'use client'

import { useRef, useState } from 'react'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { KeenIcon } from '@/components/ui/keenicons'
import { ProvinceCitySelect } from '@atlas/ui'
import { nationalCodeSchema, registerGroupSchema, type RegisterGroupValues } from '@/lib/validations/reception'
import { ageGroupLabels, genderLabels, idDocTypeLabels } from '@/lib/constants/person'

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

type Prefill = {
  firstName: string
  lastName: string
  gender: 'MALE' | 'FEMALE'
  ageGroup: 'UNDER_10' | 'OVER_10'
  mobile: string
  province: string
  city: string
  address: string
  idDocType: 'NATIONAL_CARD' | 'BIRTH_CERT' | 'DRIVER_LICENSE' | 'VEHICLE_CARD' | 'OTHER'
}

const emptyMember = { firstName: '', lastName: '', gender: 'MALE' as const, ageGroup: 'OVER_10' as const, relationToSupervisor: '', mobile: '', nationalCode: '' }

export function RegisterPanel({ tenantSlug }: { tenantSlug: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [nationalCode, setNationalCode] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [duplicateStatus, setDuplicateStatus] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [prefill, setPrefill] = useState<Prefill | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState<number | null>(null)

  const { register, control, watch, setValue, handleSubmit, reset, formState: { errors } } = useForm<RegisterGroupValues>({
    resolver: zodResolver(registerGroupSchema),
    defaultValues: {
      nationalCode: '',
      firstName: '',
      lastName: '',
      gender: 'MALE',
      ageGroup: 'OVER_10',
      mobile: '',
      province: '',
      city: '',
      address: '',
      idDocType: 'NATIONAL_CARD',
      members: [],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'members' })

  async function handleCheck() {
    const parsed = nationalCodeSchema.safeParse(nationalCode)
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? 'کد ملی نامعتبر است')
      return
    }
    setInputError(null)
    setChecking(true)
    try {
      const res = await fetch(`/api/public/register/${tenantSlug}/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nationalCode: parsed.data }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error || 'خطا در بررسی کد ملی')
        return
      }
      if (json.data.alreadyRegistered) {
        setDuplicateStatus(json.data.status)
        setShowForm(false)
        return
      }
      const pf = json.data.prefill as Prefill | null
      setPrefill(pf)
      reset({
        nationalCode: parsed.data,
        firstName: pf?.firstName ?? '',
        lastName: pf?.lastName ?? '',
        gender: pf?.gender ?? 'MALE',
        ageGroup: pf?.ageGroup ?? 'OVER_10',
        mobile: pf?.mobile ?? '',
        province: pf?.province ?? '',
        city: pf?.city ?? '',
        address: pf?.address ?? '',
        idDocType: pf?.idDocType ?? 'NATIONAL_CARD',
        members: [],
      })
      setDuplicateStatus(null)
      setShowForm(true)
    } finally {
      setChecking(false)
    }
  }

  async function onSubmit(values: RegisterGroupValues) {
    setSubmitting(true)
    try {
      const res = await fetch(`/api/public/register/${tenantSlug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error || 'خطا در ثبت‌نام')
        return
      }
      setSuccess(json.data.groupCode)
    } finally {
      setSubmitting(false)
    }
  }

  if (success !== null) {
    return (
      <Alert variant="success">
        <AlertTitle>ثبت‌نام شما ثبت شد</AlertTitle>
        <AlertDescription>
          گروه شماره {success} ثبت شد. لطفاً هنگام حضور در محل، کد ملی خود را به پرسنل پذیرش ارائه دهید.
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="space-y-5">
      {!showForm && (
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>کد ملی سرپرست</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Input
                  ref={inputRef}
                  autoFocus
                  inputMode="numeric"
                  maxLength={10}
                  dir="ltr"
                  placeholder="کد ملی ۱۰ رقمی"
                  value={nationalCode}
                  onChange={(e) => setNationalCode(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleCheck()
                    }
                  }}
                />
                <Button type="button" variant="primary" disabled={checking} onClick={handleCheck}>
                  {checking ? 'در حال بررسی...' : 'ادامه'}
                </Button>
              </div>
              {inputError && <p className="text-destructive text-xs mt-1">{inputError}</p>}
            </div>
          </CardContent>
        </Card>
      )}

      {duplicateStatus && (
        <Alert variant="warning">
          <AlertTitle>قبلاً ثبت شده‌اید</AlertTitle>
          <AlertDescription>این کد ملی قبلاً برای این دوره ثبت‌نام یا پذیرش شده است.</AlertDescription>
        </Alert>
      )}

      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {prefill && (
            <Alert variant="info">
              <AlertTitle>اطلاعات قبلی شما بارگذاری شد</AlertTitle>
              <AlertDescription>در صورت نیاز می‌توانید فیلدها را ویرایش کنید.</AlertDescription>
            </Alert>
          )}
          <Card>
            <CardHeader>
              <CardHeading>
                <CardTitle>اطلاعات سرپرست</CardTitle>
              </CardHeading>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>کد ملی</Label>
                <Input value={nationalCode} disabled dir="ltr" className="font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="firstName">نام <span className="text-destructive">*</span></Label>
                  <Input id="firstName" {...register('firstName')} />
                  <FieldError message={errors.firstName?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="lastName">نام‌خانوادگی <span className="text-destructive">*</span></Label>
                  <Input id="lastName" {...register('lastName')} />
                  <FieldError message={errors.lastName?.message} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>جنسیت <span className="text-destructive">*</span></Label>
                  <Controller
                    control={control}
                    name="gender"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Object.entries(genderLabels).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="mobile">موبایل <span className="text-destructive">*</span></Label>
                  <Input id="mobile" dir="ltr" placeholder="09xxxxxxxxx" {...register('mobile')} />
                  <FieldError message={errors.mobile?.message} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>رده‌ی سنی <span className="text-destructive">*</span></Label>
                  <Controller
                    control={control}
                    name="ageGroup"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Object.entries(ageGroupLabels).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>نوع مدرک شناسایی</Label>
                  <Controller
                    control={control}
                    name="idDocType"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Object.entries(idDocTypeLabels).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
              </div>
              <ProvinceCitySelect
                province={watch('province') ?? ''}
                city={watch('city') ?? ''}
                onProvinceChange={(v) => setValue('province', v)}
                onCityChange={(v) => setValue('city', v)}
              />
              <div className="space-y-1.5">
                <Label htmlFor="address">آدرس</Label>
                <Input id="address" {...register('address')} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardHeading>
                <CardTitle>اعضای گروه (اختیاری)</CardTitle>
              </CardHeading>
              <Button type="button" variant="outline" size="sm" onClick={() => append(emptyMember)}>
                <KeenIcon icon="plus" className="me-1 text-xs" />
                افزودن عضو
              </Button>
            </CardHeader>
            {fields.length > 0 && (
              <CardContent className="space-y-4">
                {fields.map((field, index) => (
                  <div key={field.id} className="space-y-3 rounded-md border border-border p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground">عضو {index + 1}</p>
                      <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)}>حذف</Button>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>نام</Label>
                        <Input {...register(`members.${index}.firstName`)} />
                        <FieldError message={errors.members?.[index]?.firstName?.message} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>نام‌خانوادگی</Label>
                        <Input {...register(`members.${index}.lastName`)} />
                        <FieldError message={errors.members?.[index]?.lastName?.message} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>جنسیت</Label>
                        <Controller
                          control={control}
                          name={`members.${index}.gender`}
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {Object.entries(genderLabels).map(([value, label]) => (
                                  <SelectItem key={value} value={value}>{label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>رده‌ی سنی</Label>
                        <Controller
                          control={control}
                          name={`members.${index}.ageGroup`}
                          render={({ field }) => (
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {Object.entries(ageGroupLabels).map(([value, label]) => (
                                  <SelectItem key={value} value={value}>{label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label>نسبت با سرپرست</Label>
                        <Input {...register(`members.${index}.relationToSupervisor`)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>کد ملی (اختیاری)</Label>
                        <Input inputMode="numeric" maxLength={10} dir="ltr" {...register(`members.${index}.nationalCode`)} />
                        <FieldError message={errors.members?.[index]?.nationalCode?.message} />
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            )}
          </Card>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'در حال ثبت...' : 'ثبت‌نام'}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
