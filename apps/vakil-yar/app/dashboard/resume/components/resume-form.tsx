'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useForm, useFieldArray, type Path } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent, CardFooter,
  Button, Input, Label, Textarea, Checkbox,
  Progress, Badge, KeenIcon, ProvinceCitySelect,
  useS3FileUpload,
} from '@atlas/ui'
import { resumeProfileSchema, type ResumeProfileInput } from '@/lib/validations/resume'
import { SERVICE_METHODS, DEFAULT_RESUME_TEMPLATE, isResumeTemplateKey } from '@/lib/resume/constants'
import type { LawyerProfile, Specialty } from '@/lib/db'
import type { ResumeProfile } from '@/app/vakil/[slug]/components/types'
import { TemplatePicker } from './template-picker'

type ProfileWithRelations = LawyerProfile & {
  specialties: Specialty[]
  educations: { id: string; degree: string; fieldOfStudy: string | null; institution: string; graduationYear: number | null }[]
  workExperiences: { id: string; title: string; organization: string; startYear: number | null; endYear: number | null; description: string | null }[]
  certifications: { id: string; title: string; issuer: string | null; year: number | null }[]
  publications: { id: string; title: string; url: string | null; year: number | null }[]
  languages: { id: string; name: string; level: string | null }[]
  associationMemberships: { id: string; name: string; role: string | null }[]
}

interface ResumeFormProps {
  profile: ProfileWithRelations
  specialties: Specialty[]
  completion: number
  userFullName: string
  roleKey: string
}

function toDefaults(profile: ProfileWithRelations): ResumeProfileInput {
  return {
    bio: profile.bio,
    photoUrl: profile.photoUrl,
    city: profile.city,
    province: profile.province,
    barAssociation: profile.barAssociation,
    licenseNumber: profile.licenseNumber,
    practiceStartYear: profile.practiceStartYear,
    serviceMethods: profile.serviceMethods as ResumeProfileInput['serviceMethods'],
    officeAddress: profile.officeAddress,
    officeMapUrl: profile.officeMapUrl,
    workingHours: profile.workingHours,
    contactPhone: profile.contactPhone,
    contactEmail: profile.contactEmail,
    caseHighlights: profile.caseHighlights,
    templateKey: isResumeTemplateKey(profile.templateKey) ? profile.templateKey : DEFAULT_RESUME_TEMPLATE,
    specialtyIds: profile.specialties.map((s) => s.id),
    educations: profile.educations,
    workExperiences: profile.workExperiences,
    certifications: profile.certifications,
    publications: profile.publications,
    languages: profile.languages,
    associationMemberships: profile.associationMemberships,
  }
}

const STATUS_LABEL: Record<string, { label: string; variant: 'secondary' | 'primary' | 'success' }> = {
  DRAFT: { label: 'پیش‌نویس', variant: 'secondary' },
  SUBMITTED: { label: 'در صف بررسی', variant: 'primary' },
  PUBLISHED: { label: 'منتشرشده', variant: 'success' },
}

export function ResumeForm({ profile, specialties, completion, userFullName, roleKey }: ResumeFormProps) {
  const [status, setStatus] = useState(profile.status)
  const [rejectedReason, setRejectedReason] = useState(profile.rejectedReason)
  const [submitting, setSubmitting] = useState(false)
  // مقدار bucket عمداً رشته‌ی مستقیم است، نه import از @atlas/s3 — آن پکیج minio را
  // (وابسته به ماژول‌های Node مثل fs) به باندل کلاینت می‌کشد. مقدار باید با
  // BUCKETS.LAWYER_PHOTOS در packages/core/s3/src/index.ts هم‌خوان بماند.
  const uploadPhoto = useS3FileUpload({ bucket: 'lawyer-photos', folder: profile.userId })

  const {
    register, handleSubmit, control, watch, setValue, formState: { errors, isSubmitting },
  } = useForm<ResumeProfileInput>({
    resolver: zodResolver(resumeProfileSchema) as never,
    defaultValues: toDefaults(profile),
  })

  const educations = useFieldArray({ control, name: 'educations' })
  const workExperiences = useFieldArray({ control, name: 'workExperiences' })
  const certifications = useFieldArray({ control, name: 'certifications' })
  const publications = useFieldArray({ control, name: 'publications' })
  const languages = useFieldArray({ control, name: 'languages' })
  const associationMemberships = useFieldArray({ control, name: 'associationMemberships' })

  const photoUrl = watch('photoUrl')
  const specialtyIds = watch('specialtyIds')
  const serviceMethods = watch('serviceMethods')
  const templateKey = watch('templateKey')
  const readOnly = status === 'SUBMITTED'

  // پیش‌نمایش زنده‌ی قالب — از مقادیر فعلی فرم ساخته می‌شود (نه فقط آخرین ذخیره)، تا
  // جابه‌جایی قالب و ویرایش محتوا هر دو بلافاصله در پیش‌نمایش دیده شوند. همان کامپوننت‌های
  // app/vakil/[slug]/templates که صفحه‌ی عمومی رندر می‌کند اینجا هم استفاده می‌شوند —
  // پیاده‌سازی جدا برای پیش‌نمایش نداریم.
  const previewBio = watch('bio')
  const previewCity = watch('city')
  const previewCaseHighlights = watch('caseHighlights')
  const previewOfficeAddress = watch('officeAddress')
  const previewWorkingHours = watch('workingHours')
  const previewContactPhone = watch('contactPhone')
  const previewContactEmail = watch('contactEmail')
  const previewEducations = watch('educations')
  const previewWorkExperiences = watch('workExperiences')
  const previewCertifications = watch('certifications')
  const previewPublications = watch('publications')

  const previewProfile: ResumeProfile = {
    ...profile,
    templateKey,
    bio: previewBio || null,
    city: previewCity || null,
    photoUrl: photoUrl || null,
    caseHighlights: previewCaseHighlights || null,
    serviceMethods,
    officeAddress: previewOfficeAddress || null,
    workingHours: previewWorkingHours || null,
    contactPhone: previewContactPhone || null,
    contactEmail: previewContactEmail || null,
    user: { fullName: userFullName },
    specialties: specialties
      .filter((s) => specialtyIds.includes(s.id))
      .map((s) => ({ id: s.id, label: s.label })),
    educations: previewEducations
      .filter((e) => e.degree || e.institution)
      .map((e, i) => ({
        id: e.id ?? `preview-edu-${i}`,
        degree: e.degree || '',
        fieldOfStudy: e.fieldOfStudy || null,
        institution: e.institution || '',
        graduationYear: e.graduationYear ?? null,
      })),
    workExperiences: previewWorkExperiences
      .filter((w) => w.title || w.organization)
      .map((w, i) => ({
        id: w.id ?? `preview-work-${i}`,
        title: w.title || '',
        organization: w.organization || '',
        startYear: w.startYear ?? null,
        endYear: w.endYear ?? null,
      })),
    certifications: previewCertifications
      .filter((c) => c.title)
      .map((c, i) => ({ id: c.id ?? `preview-cert-${i}`, title: c.title || '', issuer: c.issuer || null })),
    publications: previewPublications
      .filter((p) => p.title)
      .map((p, i) => ({ id: p.id ?? `preview-pub-${i}`, title: p.title || '' })),
  }

  async function onPhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const result = await uploadPhoto.mutateAsync(file)
      setValue('photoUrl', result.url, { shouldDirty: true })
    } catch {
      // toast در خود هوک نمایش داده می‌شود
    }
  }

  function toggleSpecialty(id: string, checked: boolean) {
    const next = checked ? [...specialtyIds, id] : specialtyIds.filter((s) => s !== id)
    setValue('specialtyIds', next, { shouldDirty: true })
  }

  function toggleServiceMethod(value: 'IN_PERSON' | 'PHONE' | 'ONLINE', checked: boolean) {
    const next = checked ? [...serviceMethods, value] : serviceMethods.filter((s) => s !== value)
    setValue('serviceMethods', next, { shouldDirty: true })
  }

  async function onSave(values: ResumeProfileInput) {
    const res = await fetch('/api/resume/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    })
    const json = await res.json()
    if (!json.success) {
      toast.error(json.error || 'خطا در ذخیره')
      return
    }
    setStatus(json.data.status)
    if (json.wasUnpublished) {
      toast.success('تغییرات ذخیره شد — چون رزومه منتشرشده بود، برای اعمال تغییرات باید دوباره برای بررسی ارسال شود.')
    } else {
      toast.success('تغییرات ذخیره شد')
    }
  }

  async function onSubmitForReview() {
    setSubmitting(true)
    try {
      const res = await fetch('/api/resume/profile/submit', { method: 'POST' })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ارسال')
        return
      }
      setStatus(json.data.status)
      setRejectedReason(null)
      toast.success('رزومه برای بررسی مدیر سامانه ارسال شد')
    } finally {
      setSubmitting(false)
    }
  }

  const statusInfo = STATUS_LABEL[status]

  return (
    <form onSubmit={handleSubmit(onSave)} className="space-y-5">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
            {status === 'PUBLISHED' && (
              <Badge variant="success" className="gap-1">
                <KeenIcon icon="verify" className="text-sm" />
                پروانه‌ی تأییدشده
              </Badge>
            )}
          </div>
          <div className="flex min-w-52 items-center gap-2">
            <span className="text-xs text-muted-foreground shrink-0">تکمیل پروفایل</span>
            <Progress value={completion} className="h-2" />
            <span className="text-xs text-muted-foreground shrink-0">{completion}٪</span>
          </div>
        </CardContent>
        {rejectedReason && (
          <CardContent className="border-t pt-4">
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning-foreground">
              این رزومه نیاز به بازبینی و تکمیل دارد: {rejectedReason}
            </div>
          </CardContent>
        )}
        {readOnly && (
          <CardContent className="border-t pt-4">
            <div className="rounded-lg border border-info/30 bg-info/10 p-3 text-sm text-info-foreground">
              رزومه در صف بررسی مدیر سامانه است و تا مشخص‌شدن نتیجه قابل ویرایش نیست.
            </div>
          </CardContent>
        )}
      </Card>

      <TemplatePicker
        value={templateKey}
        onChange={(key) => setValue('templateKey', key, { shouldDirty: true })}
        previewProfile={previewProfile}
        roleKey={roleKey}
        disabled={readOnly}
      />

      <Card>
        <CardHeader><CardTitle>اطلاعات هویتی و حرفه‌ای</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex size-20 items-center justify-center overflow-hidden rounded-full border bg-muted">
              {photoUrl ? (
                <Image src={photoUrl} alt={userFullName} fill className="object-cover" />
              ) : (
                <KeenIcon icon="user" className="text-2xl text-muted-foreground" />
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="photo">عکس پرسنلی</Label>
              <Input id="photo" type="file" accept="image/*" disabled={readOnly || uploadPhoto.isPending}
                onChange={onPhotoSelected} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>نام و نام خانوادگی</Label>
              <Input value={userFullName} disabled />
              <p className="text-xs text-muted-foreground">از پروفایل حساب کاربری می‌آید — از تنظیمات حساب ویرایش کنید.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="licenseNumber">شماره پروانه وکالت</Label>
              <Input id="licenseNumber" disabled={readOnly} {...register('licenseNumber')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="barAssociation">کانون عضویت</Label>
              <Input id="barAssociation" disabled={readOnly} {...register('barAssociation')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="practiceStartYear">سال شروع فعالیت (شمسی)</Label>
              <Input id="practiceStartYear" type="number" disabled={readOnly} {...register('practiceStartYear')} />
            </div>
          </div>

          <ProvinceCitySelect
            province={watch('province') || ''}
            city={watch('city') || ''}
            onProvinceChange={(v) => setValue('province', v, { shouldDirty: true })}
            onCityChange={(v) => setValue('city', v, { shouldDirty: true })}
            disabled={readOnly}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>تخصص‌ها</CardTitle></CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {specialties.map((s) => (
              <label key={s.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={specialtyIds.includes(s.id)}
                  disabled={readOnly}
                  onCheckedChange={(checked) => toggleSpecialty(s.id, !!checked)}
                />
                {s.label}
              </label>
            ))}
          </div>
          {errors.specialtyIds && <p className="mt-2 text-xs text-destructive">{errors.specialtyIds.message}</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>خدمات و راه‌های ارتباط</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            {SERVICE_METHODS.map((m) => (
              <label key={m.value} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={serviceMethods.includes(m.value)}
                  disabled={readOnly}
                  onCheckedChange={(checked) => toggleServiceMethod(m.value, !!checked)}
                />
                {m.label}
              </label>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="officeAddress">آدرس دفتر</Label>
              <Input id="officeAddress" disabled={readOnly} {...register('officeAddress')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="officeMapUrl">لینک نقشه</Label>
              <Input id="officeMapUrl" disabled={readOnly} {...register('officeMapUrl')} />
              {errors.officeMapUrl && <p className="text-xs text-destructive">{errors.officeMapUrl.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="workingHours">ساعات کاری</Label>
              <Input id="workingHours" placeholder="شنبه تا چهارشنبه، ۹ تا ۱۷" disabled={readOnly} {...register('workingHours')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactPhone">تلفن تماس</Label>
              <Input id="contactPhone" disabled={readOnly} {...register('contactPhone')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactEmail">ایمیل</Label>
              <Input id="contactEmail" disabled={readOnly} {...register('contactEmail')} />
              {errors.contactEmail && <p className="text-xs text-destructive">{errors.contactEmail.message}</p>}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>درباره‌ی من و نمونه پرونده‌ها</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="bio">درباره‌ی من</Label>
            <Textarea id="bio" rows={5} disabled={readOnly} {...register('bio')} />
            {errors.bio && <p className="text-xs text-destructive">{errors.bio.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="caseHighlights">نمونه پرونده‌های موفق</Label>
            <p className="text-xs text-warning-foreground">
              هشدار: نام، کد ملی یا هر اطلاعات هویتی‌ای که موکل را قابل‌شناسایی کند اینجا ننویسید — طبق قواعد تأیید مدیر سامانه رد می‌شود.
            </p>
            <Textarea id="caseHighlights" rows={5} disabled={readOnly} {...register('caseHighlights')} />
          </div>
        </CardContent>
      </Card>

      <RepeatableCard
        title="تحصیلات"
        readOnly={readOnly}
        fields={educations.fields}
        onAdd={() => educations.append({ degree: '', institution: '', fieldOfStudy: '', graduationYear: undefined })}
        onRemove={educations.remove}
        renderRow={(index) => (
          <div className="grid flex-1 gap-3 sm:grid-cols-4">
            <Input placeholder="مقطع" disabled={readOnly} {...register(`educations.${index}.degree` as Path<ResumeProfileInput>)} />
            <Input placeholder="رشته" disabled={readOnly} {...register(`educations.${index}.fieldOfStudy` as Path<ResumeProfileInput>)} />
            <Input placeholder="دانشگاه/مؤسسه" disabled={readOnly} {...register(`educations.${index}.institution` as Path<ResumeProfileInput>)} />
            <Input type="number" placeholder="سال فارغ‌التحصیلی" disabled={readOnly} {...register(`educations.${index}.graduationYear` as Path<ResumeProfileInput>)} />
          </div>
        )}
      />

      <RepeatableCard
        title="سوابق شغلی"
        readOnly={readOnly}
        fields={workExperiences.fields}
        onAdd={() => workExperiences.append({ title: '', organization: '', startYear: undefined, endYear: undefined, description: '' })}
        onRemove={workExperiences.remove}
        renderRow={(index) => (
          <div className="grid flex-1 gap-3 sm:grid-cols-5">
            <Input placeholder="سمت" disabled={readOnly} {...register(`workExperiences.${index}.title` as Path<ResumeProfileInput>)} />
            <Input placeholder="سازمان" disabled={readOnly} {...register(`workExperiences.${index}.organization` as Path<ResumeProfileInput>)} />
            <Input type="number" placeholder="از سال" disabled={readOnly} {...register(`workExperiences.${index}.startYear` as Path<ResumeProfileInput>)} />
            <Input type="number" placeholder="تا سال" disabled={readOnly} {...register(`workExperiences.${index}.endYear` as Path<ResumeProfileInput>)} />
            <Input placeholder="توضیح" disabled={readOnly} {...register(`workExperiences.${index}.description` as Path<ResumeProfileInput>)} />
          </div>
        )}
      />

      <RepeatableCard
        title="دوره‌ها و گواهی‌نامه‌ها"
        readOnly={readOnly}
        fields={certifications.fields}
        onAdd={() => certifications.append({ title: '', issuer: '', year: undefined })}
        onRemove={certifications.remove}
        renderRow={(index) => (
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <Input placeholder="عنوان دوره" disabled={readOnly} {...register(`certifications.${index}.title` as Path<ResumeProfileInput>)} />
            <Input placeholder="مرکز صادرکننده" disabled={readOnly} {...register(`certifications.${index}.issuer` as Path<ResumeProfileInput>)} />
            <Input type="number" placeholder="سال" disabled={readOnly} {...register(`certifications.${index}.year` as Path<ResumeProfileInput>)} />
          </div>
        )}
      />

      <RepeatableCard
        title="مقالات و تألیفات"
        readOnly={readOnly}
        fields={publications.fields}
        onAdd={() => publications.append({ title: '', url: '', year: undefined })}
        onRemove={publications.remove}
        renderRow={(index) => (
          <div className="grid flex-1 gap-3 sm:grid-cols-3">
            <Input placeholder="عنوان" disabled={readOnly} {...register(`publications.${index}.title` as Path<ResumeProfileInput>)} />
            <Input placeholder="لینک" disabled={readOnly} {...register(`publications.${index}.url` as Path<ResumeProfileInput>)} />
            <Input type="number" placeholder="سال" disabled={readOnly} {...register(`publications.${index}.year` as Path<ResumeProfileInput>)} />
          </div>
        )}
      />

      <RepeatableCard
        title="زبان‌ها"
        readOnly={readOnly}
        fields={languages.fields}
        onAdd={() => languages.append({ name: '', level: '' })}
        onRemove={languages.remove}
        renderRow={(index) => (
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <Input placeholder="زبان" disabled={readOnly} {...register(`languages.${index}.name` as Path<ResumeProfileInput>)} />
            <Input placeholder="سطح" disabled={readOnly} {...register(`languages.${index}.level` as Path<ResumeProfileInput>)} />
          </div>
        )}
      />

      <RepeatableCard
        title="عضویت در انجمن‌ها"
        readOnly={readOnly}
        fields={associationMemberships.fields}
        onAdd={() => associationMemberships.append({ name: '', role: '' })}
        onRemove={associationMemberships.remove}
        renderRow={(index) => (
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            <Input placeholder="نام انجمن" disabled={readOnly} {...register(`associationMemberships.${index}.name` as Path<ResumeProfileInput>)} />
            <Input placeholder="سمت" disabled={readOnly} {...register(`associationMemberships.${index}.role` as Path<ResumeProfileInput>)} />
          </div>
        )}
      />

      {status === 'PUBLISHED' && profile.slug && (
        <Card>
          <CardContent className="flex items-center justify-between py-4">
            <span className="text-sm text-muted-foreground">صفحه‌ی عمومی شما منتشر است</span>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/vakil/${profile.slug}`} target="_blank">مشاهده‌ی صفحه‌ی عمومی</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end gap-3">
        <Button type="submit" variant="outline" disabled={readOnly || isSubmitting}>
          ذخیره‌ی پیش‌نویس
        </Button>
        <Button type="button" variant="primary" disabled={readOnly || submitting} onClick={onSubmitForReview}>
          ارسال برای بررسی
        </Button>
      </div>
    </form>
  )
}

interface RepeatableCardProps {
  title: string
  readOnly: boolean
  fields: { id: string }[]
  onAdd: () => void
  onRemove: (index: number) => void
  renderRow: (index: number) => React.ReactNode
}

function RepeatableCard({ title, readOnly, fields, onAdd, onRemove, renderRow }: RepeatableCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>{title}</CardTitle>
        {!readOnly && (
          <Button type="button" variant="outline" size="sm" onClick={onAdd}>
            <KeenIcon icon="plus" className="me-1 text-sm" />
            افزودن
          </Button>
        )}
      </CardHeader>
      {fields.length > 0 && (
        <CardContent className="space-y-3">
          {fields.map((field, index) => (
            <div key={field.id} className="flex items-start gap-3">
              {renderRow(index)}
              {!readOnly && (
                <Button type="button" variant="ghost" size="icon" onClick={() => onRemove(index)}>
                  <KeenIcon icon="trash" className="text-sm text-destructive" />
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      )}
      <CardFooter />
    </Card>
  )
}
