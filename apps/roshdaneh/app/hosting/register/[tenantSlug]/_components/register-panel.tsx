// Source: apps/mizban/app/dashboard/reception/_components/{reception-panel,supervisor-form,member-form,vehicle-form}.tsx (آداپته برای فرم عمومی بدون auth)
'use client'

import { useEffect, useRef, useState } from 'react'
import { useForm, useFieldArray, Controller, type Resolver } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Alert, AlertTitle, AlertDescription } from '@atlas/ui'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { JalaliDatePicker } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { ProvinceCitySelect } from '@atlas/ui'
import { CarPlateInput, MotorcyclePlateInput } from '@/bonyad/components/common/plate-input'
import {
  nationalCodeSchema,
  registerGroupSchema,
  registerGroupUpdateSchema,
  type RegisterGroupValues,
} from '@/bonyad/lib/hosting/validations/reception'
import { ageGroupLabels, genderLabels, idDocTypeLabels } from '@/bonyad/lib/hosting/constants/person'
import { vehicleTypeLabels } from '@/bonyad/lib/hosting/constants/vehicle'
import { mealSlotLabels, mealSlotOrder } from '@/bonyad/lib/hosting/constants/meal'

const MOSQUE_LOCATION_LINKS = {
  neshan: 'https://nshn.ir/3f_b1Ok5yJFbBS',
  googleMaps: 'https://maps.app.goo.gl/XPEKh25EMKo92gH49',
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-destructive text-xs mt-1">{message}</p>
}

type Prefill = {
  firstName: string
  lastName: string
  gender: 'MALE' | 'FEMALE'
  mobile: string
  province: string
  city: string
  address: string
  idDocType: 'NATIONAL_CARD' | 'BIRTH_CERT' | 'DRIVER_LICENSE' | 'VEHICLE_CARD' | 'OTHER'
}

type EditMember = {
  firstName: string
  lastName: string
  gender: 'MALE' | 'FEMALE'
  ageGroup: 'UNDER_10' | 'OVER_10'
  relationToSupervisor: string
  mobile: string
  nationalCode: string
}

type EditVehicle =
  | { type: 'CAR'; carLeftDigits: string; carLetter: string; carRightDigits: string; carRegionCode: string; note: string }
  | { type: 'MOTORCYCLE'; motoTopDigits: string; motoBottomDigits: string; note: string }

type EditData = Prefill & {
  entryDate: string
  entrySlot: string
  exitDate: string
  exitSlot: string
  members: EditMember[]
  vehicles: EditVehicle[]
}

const emptyMember = { firstName: '', lastName: '', gender: 'MALE' as const, ageGroup: 'OVER_10' as const, relationToSupervisor: '', mobile: '', nationalCode: '' }
const emptyCarVehicle = { type: 'CAR' as const, carLeftDigits: '', carLetter: '', carRightDigits: '', carRegionCode: '', note: '' }

/** فایل انتخاب/گرفته‌شده را روی canvas می‌کشد و jpeg خروجی می‌دهد (مطابق قرارداد savePersonPhoto). */
function fileToJpegDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('خطا در خواندن فایل'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('فایل تصویر نامعتبر است'))
      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('خطا در پردازش تصویر'))
        ctx.drawImage(img, 0, 0)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

function SupervisorPhotoField({
  value,
  onChange,
  error,
  required,
}: {
  value?: string
  onChange: (dataUrl: string) => void
  error?: string
  required: boolean
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    try {
      onChange(await fileToJpegDataUrl(file))
    } catch {
      toast.error('خطا در پردازش عکس')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-1.5">
      <Label>
        عکس سرپرست {required && <span className="text-destructive">*</span>}
      </Label>
      <div className="flex items-center gap-3">
        {value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="عکس سرپرست" className="h-16 w-16 rounded-md object-cover border border-border" />
        )}
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
          {busy ? 'در حال بارگذاری...' : value ? 'تغییر عکس' : 'گرفتن/انتخاب عکس'}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
      <FieldError message={error} />
    </div>
  )
}

export function RegisterPanel({
  tenantSlug,
  refCode,
  eventStartDate,
  eventEndDate,
  eventStartSlot,
  eventEndSlot,
}: {
  tenantSlug: string
  refCode?: string
  eventStartDate: string
  eventEndDate: string
  eventStartSlot: string
  eventEndSlot: string
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [nationalCode, setNationalCode] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)
  const [duplicateStatus, setDuplicateStatus] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [prefill, setPrefill] = useState<Prefill | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState<number | null>(null)

  const resolver: Resolver<RegisterGroupValues> = async (values, context, options) => {
    const schema = isEditMode ? registerGroupUpdateSchema : registerGroupSchema
    const dynamicResolver = zodResolver(schema) as unknown as Resolver<RegisterGroupValues>
    return dynamicResolver(values, context, options)
  }

  const { register, control, watch, setValue, handleSubmit, reset, formState: { errors } } = useForm<RegisterGroupValues>({
    resolver,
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
      photoDataUrl: undefined,
      entryDate: '',
      entrySlot: undefined,
      exitDate: '',
      exitSlot: undefined,
      members: [],
      vehicles: [],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'members' })
  const { fields: vehicleFields, append: appendVehicle, remove: removeVehicle } = useFieldArray({ control, name: 'vehicles' })

  // فقط در روز شروع/پایانِ خودِ دوره باید موقعیت‌های ورود/خروج به بازه‌ی رسمی دوره محدود شوند؛
  // در روزهای میانی همه‌ی موقعیت‌ها معتبرند.
  const entryDateValue = watch('entryDate')
  const exitDateValue = watch('exitDate')
  const entrySlotValue = watch('entrySlot')
  const exitSlotValue = watch('exitSlot')

  const entrySlotOptions = Object.entries(mealSlotLabels).filter(
    ([value]) => entryDateValue !== eventStartDate || mealSlotOrder[value] >= mealSlotOrder[eventStartSlot]
  )
  const exitSlotOptions = Object.entries(mealSlotLabels).filter(
    ([value]) => exitDateValue !== eventEndDate || mealSlotOrder[value] <= mealSlotOrder[eventEndSlot]
  )

  useEffect(() => {
    if (entrySlotValue && !entrySlotOptions.some(([value]) => value === entrySlotValue)) {
      setValue('entrySlot', undefined as never)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryDateValue])

  useEffect(() => {
    if (exitSlotValue && !exitSlotOptions.some(([value]) => value === exitSlotValue)) {
      setValue('exitSlot', undefined as never)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exitDateValue])

  async function handleCheck() {
    const parsed = nationalCodeSchema.safeParse(nationalCode)
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? 'کد ملی نامعتبر است')
      return
    }
    setInputError(null)
    setChecking(true)
    try {
      const res = await fetch(`/api/hosting/public/register/${tenantSlug}/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nationalCode: parsed.data, ref: refCode }),
      })
      const json = await res.json()
      if (!res.ok) {
        toast.error(json.error || 'خطا در بررسی کد ملی')
        return
      }

      if (json.data.alreadyRegistered) {
        if (!json.data.canEdit || !json.data.edit) {
          setDuplicateStatus(json.data.status)
          setShowForm(false)
          setIsEditMode(false)
          return
        }
        const edit = json.data.edit as EditData
        setIsEditMode(true)
        setPrefill(null)
        reset({
          nationalCode: parsed.data,
          firstName: edit.firstName,
          lastName: edit.lastName,
          gender: edit.gender,
          ageGroup: 'OVER_10',
          mobile: edit.mobile,
          province: edit.province,
          city: edit.city,
          address: edit.address,
          idDocType: edit.idDocType,
          photoDataUrl: undefined,
          entryDate: edit.entryDate,
          entrySlot: (edit.entrySlot || undefined) as RegisterGroupValues['entrySlot'],
          exitDate: edit.exitDate,
          exitSlot: (edit.exitSlot || undefined) as RegisterGroupValues['exitSlot'],
          members: edit.members,
          vehicles: edit.vehicles,
        })
        setDuplicateStatus(null)
        setShowForm(true)
        return
      }

      const pf = json.data.prefill as Prefill | null
      setIsEditMode(false)
      setPrefill(pf)
      reset({
        nationalCode: parsed.data,
        firstName: pf?.firstName ?? '',
        lastName: pf?.lastName ?? '',
        gender: pf?.gender ?? 'MALE',
        ageGroup: 'OVER_10',
        mobile: pf?.mobile ?? '',
        province: pf?.province ?? '',
        city: pf?.city ?? '',
        address: pf?.address ?? '',
        idDocType: pf?.idDocType ?? 'NATIONAL_CARD',
        photoDataUrl: undefined,
        entryDate: '',
        entrySlot: undefined,
        exitDate: '',
        exitSlot: undefined,
        members: [],
        vehicles: [],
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
      const res = await fetch(`/api/hosting/public/register/${tenantSlug}`, {
        method: isEditMode ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, ref: refCode }),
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
        <AlertDescription className="space-y-2">
          <p>گروه شماره {success} ثبت شد. لطفاً هنگام حضور در محل، کد ملی خود را به پرسنل پذیرش ارائه دهید.</p>
          <p>
            لوکیشن مسجد:{' '}
            <a href={MOSQUE_LOCATION_LINKS.neshan} target="_blank" rel="noreferrer" className="text-primary underline">
              نشان
            </a>
            {' | '}
            <a href={MOSQUE_LOCATION_LINKS.googleMaps} target="_blank" rel="noreferrer" className="text-primary underline">
              گوگل‌مپ
            </a>
          </p>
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
          <AlertDescription>این کد ملی قبلاً برای این دوره پذیرش شده و دیگر از طریق این فرم قابل ویرایش نیست.</AlertDescription>
        </Alert>
      )}

      {showForm && (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {isEditMode && (
            <Alert variant="info">
              <AlertTitle>ویرایش ثبت‌نام قبلی</AlertTitle>
              <AlertDescription>ثبت‌نام قبلی شما بارگذاری شد. فیلدها را اصلاح و دوباره ثبت کنید.</AlertDescription>
            </Alert>
          )}
          {prefill && !isEditMode && (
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
              <Controller
                control={control}
                name="photoDataUrl"
                render={({ field }) => (
                  <SupervisorPhotoField
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.photoDataUrl?.message}
                    required={!isEditMode}
                  />
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardHeading>
                <CardTitle>بازه‌ی ورود و خروج گروه</CardTitle>
              </CardHeading>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="entryDate">روز ورود <span className="text-destructive">*</span></Label>
                  <Controller
                    control={control}
                    name="entryDate"
                    render={({ field }) => (
                      <JalaliDatePicker
                        value={field.value}
                        onChange={field.onChange}
                        minDate={eventStartDate}
                        maxDate={eventEndDate}
                        error={!!errors.entryDate}
                      />
                    )}
                  />
                  <FieldError message={errors.entryDate?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label>موقعیت ورود <span className="text-destructive">*</span></Label>
                  <Controller
                    control={control}
                    name="entrySlot"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger><SelectValue placeholder="انتخاب کنید" /></SelectTrigger>
                        <SelectContent>
                          {entrySlotOptions.map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError message={errors.entrySlot?.message} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="exitDate">روز خروج <span className="text-destructive">*</span></Label>
                  <Controller
                    control={control}
                    name="exitDate"
                    render={({ field }) => (
                      <JalaliDatePicker
                        value={field.value}
                        onChange={field.onChange}
                        minDate={eventStartDate}
                        maxDate={eventEndDate}
                        error={!!errors.exitDate}
                      />
                    )}
                  />
                  <FieldError message={errors.exitDate?.message} />
                </div>
                <div className="space-y-1.5">
                  <Label>موقعیت خروج <span className="text-destructive">*</span></Label>
                  <Controller
                    control={control}
                    name="exitSlot"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger><SelectValue placeholder="انتخاب کنید" /></SelectTrigger>
                        <SelectContent>
                          {exitSlotOptions.map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <FieldError message={errors.exitSlot?.message} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardHeading>
                <CardTitle>اعضای گروه</CardTitle>
              </CardHeading>
            </CardHeader>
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
                      <Label>کد ملی <span className="text-destructive">*</span></Label>
                      <Input inputMode="numeric" maxLength={10} dir="ltr" {...register(`members.${index}.nationalCode`)} />
                      <FieldError message={errors.members?.[index]?.nationalCode?.message} />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>شماره تماس (اختیاری)</Label>
                    <Input dir="ltr" placeholder="09xxxxxxxxx" {...register(`members.${index}.mobile`)} />
                    <FieldError message={errors.members?.[index]?.mobile?.message} />
                  </div>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={() => append(emptyMember)}>
                <KeenIcon icon="plus" className="me-1 text-xs" />
                افزودن عضو
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardHeading>
                <CardTitle>خودروها</CardTitle>
              </CardHeading>
            </CardHeader>
            <CardContent className="space-y-4">
              {vehicleFields.map((field, index) => {
                const vehicleType = watch(`vehicles.${index}.type`)
                return (
                  <div key={field.id} className="space-y-3 rounded-md border border-border p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground">خودرو {index + 1}</p>
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeVehicle(index)}>حذف</Button>
                    </div>
                    <div className="space-y-1.5 max-w-40">
                      <Label>نوع خودرو</Label>
                      <Select
                        value={vehicleType}
                        onValueChange={(v) =>
                          setValue(
                            `vehicles.${index}`,
                            v === 'CAR'
                              ? { type: 'CAR', carLeftDigits: '', carLetter: '', carRightDigits: '', carRegionCode: '', note: '' }
                              : { type: 'MOTORCYCLE', motoTopDigits: '', motoBottomDigits: '', note: '' }
                          )
                        }
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Object.entries(vehicleTypeLabels).map(([value, label]) => (
                            <SelectItem key={value} value={value}>{label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>شماره پلاک</Label>
                      {vehicleType === 'CAR' ? (
                        <Controller
                          control={control}
                          name={`vehicles.${index}`}
                          render={({ field }) => {
                            const v = field.value as Extract<EditVehicle, { type: 'CAR' }>
                            return (
                              <CarPlateInput
                                leftDigits={v.carLeftDigits}
                                letter={v.carLetter}
                                rightDigits={v.carRightDigits}
                                regionCode={v.carRegionCode}
                                onChange={(next) =>
                                  field.onChange({
                                    type: 'CAR',
                                    carLeftDigits: next.leftDigits,
                                    carLetter: next.letter,
                                    carRightDigits: next.rightDigits,
                                    carRegionCode: next.regionCode,
                                    note: v.note,
                                  })
                                }
                              />
                            )
                          }}
                        />
                      ) : (
                        <Controller
                          control={control}
                          name={`vehicles.${index}`}
                          render={({ field }) => {
                            const v = field.value as Extract<EditVehicle, { type: 'MOTORCYCLE' }>
                            return (
                              <MotorcyclePlateInput
                                topDigits={v.motoTopDigits}
                                bottomDigits={v.motoBottomDigits}
                                onChange={(next) =>
                                  field.onChange({
                                    type: 'MOTORCYCLE',
                                    motoTopDigits: next.topDigits,
                                    motoBottomDigits: next.bottomDigits,
                                    note: v.note,
                                  })
                                }
                              />
                            )
                          }}
                        />
                      )}
                      <FieldError
                        message={
                          (errors.vehicles?.[index] as unknown as { message?: string; carLeftDigits?: { message?: string } })
                            ?.carLeftDigits?.message
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>
                        {vehicleType === 'CAR' ? 'نام خودرو' : 'مدل موتورسیکلت'} <span className="text-destructive">*</span>
                      </Label>
                      <Input {...register(`vehicles.${index}.note`)} />
                      <FieldError message={errors.vehicles?.[index]?.note?.message} />
                    </div>
                  </div>
                )
              })}
              <Button type="button" variant="outline" size="sm" onClick={() => appendVehicle(emptyCarVehicle)}>
                <KeenIcon icon="plus" className="me-1 text-xs" />
                افزودن خودرو
              </Button>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'در حال ثبت...' : isEditMode ? 'بروزرسانی ثبت‌نام' : 'ثبت‌نام'}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
