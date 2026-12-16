import { fileError, retire, store, StorageUnavailable } from '@/lib/storage'
import { identityBinding } from '@/lib/storage/domain'
import { fileImage, InvalidImage, maxForm } from '@/lib/storage/images'
import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { isValidIranianNationalCode, normalizeIranianDigits } from '@/bonyad/lib/iranian-identity'
import { governanceResponse } from '@/lib/governance/errors'
import { readFormDataWithLimit, RequestBodyTooLargeError } from '@/bonyad/lib/form-data'

const schema = z.object({
  organizationId: z.string().min(1),
  nationalCode: z.string().trim().optional().transform((value) => normalizeIranianDigits(value || '')).refine((value) => !value || isValidIranianNationalCode(value), 'کد ملی واردشده معتبر نیست.'),
  birthDate: z.string().optional().or(z.literal('')),
  gender: z.enum(['WOMAN', 'MAN', 'PREFER_NOT_TO_SAY']),
  membershipKind: z.enum(['TRAINEE', 'PARENT', 'ARKAN', 'BASIJ', 'PRAYER', 'PERSONAL']),
  clubs: z.array(z.enum(['harakat', 'javanaha', 'basij_sisters'])).max(3),
  membershipReason: z.string().trim().min(15).max(1000),
  wantsSpecialAccess: z.boolean(),
  wantsItekaf: z.boolean(),
  consent: z.literal(true),
}).refine((value) => value.wantsSpecialAccess || value.wantsItekaf, { message: 'یک مورد از امکانات ویژه یا اعتکاف را انتخاب کنید.' })
  .refine((value) => !value.wantsItekaf || value.clubs.length > 0, { message: 'برای درخواست اعتکاف، یکی از باشگاه‌های مجاز را انتخاب کنید.' })

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const [organizations, application] = await Promise.all([
    db.organization.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    db.registrationApplication.findUnique({
      where: { userId: session.user.id },
      select: { id: true, organizationId: true, nationalCode: true, birthDate: true, gender: true, membershipKind: true, clubs: true, membershipReason: true, wantsSpecialAccess: true, wantsItekaf: true, status: true, reviewNote: true, reviewedAt: true, reviewedById: true, organization: { select: { name: true } } },
    }),
  ])
  const reviewer = application?.reviewedById ? await db.user.findUnique({ where: { id: application.reviewedById }, select: { name: true } }) : null
  return NextResponse.json({ organizations, application: application ? { ...application, reviewerName: reviewer?.name || null } : null })
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const contentLength = Number(request.headers.get('content-length'))
  if (Number.isFinite(contentLength) && contentLength > maxForm) {
    return NextResponse.json({ error: 'حجم فرم ثبت‌نام بیشتر از حد مجاز است.' }, { status: 413 })
  }
  let form: FormData | null = null
  try {
    form = await readFormDataWithLimit(request, maxForm)
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) return NextResponse.json({ error: 'حجم فرم ثبت‌نام بیشتر از حد مجاز است.' }, { status: 413 })
  }
  if (!form) return NextResponse.json({ error: 'فرم درخواست قابل خواندن نیست.' }, { status: 400 })
  const parsed = schema.safeParse({
    organizationId: form.get('organizationId'), nationalCode: form.get('nationalCode'), birthDate: form.get('birthDate'),
    gender: form.get('gender'), membershipKind: form.get('membershipKind'), clubs: form.getAll('clubs'),
    membershipReason: form.get('membershipReason'), wantsSpecialAccess: form.get('wantsSpecialAccess') === 'on',
    wantsItekaf: form.get('wantsItekaf') === 'on', consent: form.get('consent') === 'on',
  })
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات درخواست معتبر نیست.' }, { status: 422 })
  const value = parsed.data
  const organization = await db.organization.findFirst({ where: { id: value.organizationId, active: true }, select: { id: true } })
  if (!organization) return NextResponse.json({ error: 'مجموعهٔ انتخاب‌شده فعال نیست.' }, { status: 404 })
  const prior = await db.registrationApplication.findUnique({ where: { userId: session.user.id }, select: { status: true, organizationId: true, identityDocumentFileId: true } })
  if (prior?.status === 'APPROVED') return NextResponse.json({ error: 'درخواست شما قبلاً تأیید شده است.' }, { status: 409 })
  if (prior?.status === 'PENDING') return NextResponse.json({ error: 'درخواست شما در حال بررسی است و فعلاً قابل ویرایش نیست.' }, { status: 409 })
  const birthDate = value.birthDate ? new Date(value.birthDate) : null
  if (birthDate && (Number.isNaN(birthDate.getTime()) || birthDate > new Date())) return NextResponse.json({ error: 'تاریخ تولد معتبر نیست.' }, { status: 422 })
  const { consent: _consent, ...applicationData } = value
  const select = { id: true, status: true } as const
  try {
    const binding = identityBinding(session.user.id, organization.id)
    const file = await store(binding, await fileImage(form.get('identityDocument')))
    const data = { ...applicationData, birthDate, consentAt: new Date(), identityDocument: null,
      identityDocumentFileId: file.id, identityDocumentMime: file.mime, status: 'PENDING' as const }
    const application = prior
      ? await db.registrationApplication.update({
        where: { userId: session.user.id, status: 'REJECTED', identityDocumentFileId: prior.identityDocumentFileId },
        data: { ...data, reviewNote: null, reviewedById: null, reviewedAt: null }, select,
      })
      : await db.registrationApplication.create({ data: { ...data, userId: session.user.id }, select })
    if (prior) await retire(prior.identityDocumentFileId, identityBinding(session.user.id, prior.organizationId))
    return NextResponse.json({ application }, { status: 201 })
  } catch (error) {
    if (error instanceof InvalidImage || error instanceof StorageUnavailable) return fileError(error)
    if (error && typeof error === 'object' && 'code' in error && ['P2002', 'P2025'].includes(String(error.code))) {
      return NextResponse.json({ error: 'وضعیت درخواست تغییر کرده است. صفحه را تازه‌سازی کنید.' }, { status: 409 })
    }
    return governanceResponse(error) ?? NextResponse.json({ error: 'ثبت درخواست انجام نشد.' }, { status: 500 })
  }
}
