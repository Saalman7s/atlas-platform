import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

const schema = z.object({
  organizationId: z.string().min(1),
  nationalCode: z.string().trim().regex(/^\d{10}$/).optional().or(z.literal('')),
  birthDate: z.string().optional().or(z.literal('')),
  gender: z.enum(['WOMAN', 'MAN', 'PREFER_NOT_TO_SAY']),
  membershipKind: z.enum(['TRAINEE', 'PARENT', 'ARKAN', 'BASIJ', 'PRAYER', 'PERSONAL']),
  clubs: z.array(z.enum(['harakat', 'javanaha', 'basij_sisters'])).max(3),
  membershipReason: z.string().trim().min(15).max(1000),
  wantsSpecialAccess: z.boolean(),
  wantsItekaf: z.boolean(),
  consent: z.literal(true),
}).refine((value) => value.wantsSpecialAccess || value.wantsItekaf, { message: 'یک مورد از امکانات ویژه یا اعتکاف را انتخاب کنید.' })

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const [organizations, application] = await Promise.all([
    db.organization.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    db.registrationApplication.findUnique({
      where: { userId: session.user.id },
      select: { id: true, organizationId: true, nationalCode: true, birthDate: true, gender: true, membershipKind: true, clubs: true, membershipReason: true, wantsSpecialAccess: true, wantsItekaf: true, status: true, reviewNote: true },
    }),
  ])
  return NextResponse.json({ organizations, application })
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'UNAUTHENTICATED' }, { status: 401 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات درخواست معتبر نیست.' }, { status: 422 })
  const value = parsed.data
  const organization = await db.organization.findFirst({ where: { id: value.organizationId, active: true }, select: { id: true } })
  if (!organization) return NextResponse.json({ error: 'مجموعهٔ انتخاب‌شده فعال نیست.' }, { status: 404 })
  const existingMembership = await db.organizationMembership.findUnique({ where: { userId_organizationId: { userId: session.user.id, organizationId: organization.id } } })
  if (existingMembership?.active) return NextResponse.json({ error: 'شما هم‌اکنون عضو فعال این مجموعه هستید.' }, { status: 409 })
  const prior = await db.registrationApplication.findUnique({ where: { userId: session.user.id }, select: { status: true } })
  if (prior?.status === 'APPROVED') return NextResponse.json({ error: 'درخواست شما قبلاً تأیید شده است.' }, { status: 409 })
  if (prior?.status === 'PENDING') return NextResponse.json({ error: 'درخواست شما در حال بررسی است و فعلاً قابل ویرایش نیست.' }, { status: 409 })
  const birthDate = value.birthDate ? new Date(value.birthDate) : null
  if (birthDate && Number.isNaN(birthDate.getTime())) return NextResponse.json({ error: 'تاریخ تولد معتبر نیست.' }, { status: 422 })
  const { consent: _consent, ...applicationData } = value

  const application = await db.registrationApplication.upsert({
    where: { userId: session.user.id },
    update: { ...applicationData, birthDate, consentAt: new Date(), status: 'PENDING', reviewNote: null, reviewedById: null, reviewedAt: null },
    create: { ...applicationData, userId: session.user.id, birthDate, consentAt: new Date(), status: 'PENDING' },
    select: { id: true, status: true },
  })
  return NextResponse.json({ application }, { status: 201 })
}
