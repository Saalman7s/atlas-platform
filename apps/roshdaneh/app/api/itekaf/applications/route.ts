import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { normalizeMobile } from '@/bonyad/lib/registration'
import { getItekafManagerScope } from '@/bonyad/lib/itekaf/access'
import { isLevel2Approved } from '@/bonyad/lib/itekaf/eligibility'
import { getLevel2Identity } from '@/bonyad/lib/itekaf/level2-identity'
import { itekafFeeRial } from '@/bonyad/lib/itekaf/pricing'
import { isZibalConfigured } from '@/bonyad/lib/payment-config'
import { OCCUPYING_APPLICATION_STATUSES } from '@/bonyad/lib/itekaf/statuses'

const applicationSchema = z.object({
  programId: z.string().min(1),
  answers: z.object({
    emergencyContact: z.string().trim().min(10).max(15)
      .refine((value) => Boolean(normalizeMobile(value)), 'شمارهٔ تماس اضطراری باید شمارهٔ موبایل معتبر باشد.')
      .transform((value) => normalizeMobile(value) as string),
    healthNotes: z.string().trim().max(500).optional().default(''),
    firstParticipation: z.boolean(),
    commitments: z.boolean().refine(Boolean, 'تأیید مقررات برنامه الزامی است.'),
  }),
})

const membershipSelect = { organizationId: true, status: true, clubs: true } as const

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })

  const [programs, applications, registration, manager] = await Promise.all([
    db.itekafProgram.findMany({
      where: { status: { in: ['OPEN', 'CLOSED'] }, organization: { active: true } },
      orderBy: { startsAt: 'asc' },
      select: {
        id: true, organizationId: true, title: true, description: true, location: true,
        startsAt: true, endsAt: true, registrationOpensAt: true, registrationClosesAt: true, capacity: true, feeAmountRial: true, status: true,
        organization: { select: { name: true } },
        _count: { select: { applications: { where: { status: { in: [...OCCUPYING_APPLICATION_STATUSES] } } } } },
      },
    }),
    db.itekafApplication.findMany({ where: { userId: session.user.id }, select: { programId: true, status: true, reviewNote: true, payments: { orderBy: { createdAt: 'desc' }, take: 1, select: { status: true, amountRial: true, refNumber: true } } } }),
    db.registrationApplication.findUnique({ where: { userId: session.user.id }, select: membershipSelect }),
    getItekafManagerScope(),
  ])
  const now = new Date()
  const identity = await getLevel2Identity(session.user.id)
  const level2Approved = identity.approved
  const effectiveClubs = registration?.clubs?.length ? registration.clubs : identity.clubs
  const feeAmountRial = itekafFeeRial(effectiveClubs)
  return NextResponse.json({
    gatewayReady: isZibalConfigured(),
    canManage: Boolean(manager),
    level2Approved,
    feeAmountRial,
    membership: registration ? { status: registration.status, clubs: registration.clubs } : null,
    programs: programs.map((program) => ({
      ...program,
      feeAmountRial,
      applicationEligible: level2Approved && (registration?.organizationId ?? identity.organizationId) === program.organizationId,
      registrationOpen: program.status === 'OPEN' && now >= program.registrationOpensAt && now <= program.registrationClosesAt,
      registrationClosed: program.status === 'CLOSED' || now > program.registrationClosesAt,
    })),
    applications,
  })
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })

  const parsed = applicationSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'فرم معتبر نیست.' }, { status: 422 })

  const program = await db.itekafProgram.findFirst({ where: { id: parsed.data.programId, organization: { active: true } } })
  if (!program) return NextResponse.json({ error: 'برنامهٔ اعتکاف پیدا نشد.' }, { status: 404 })

  const membershipApplication = await db.registrationApplication.findUnique({
    where: { userId: session.user.id },
    select: membershipSelect,
  })
  const identity = await getLevel2Identity(session.user.id)
  const effectiveOrgId = membershipApplication?.organizationId ?? identity.organizationId
  if (!identity.approved || effectiveOrgId !== program.organizationId) {
    return NextResponse.json({ error: 'برای ثبت‌نام در اعتکاف، ابتدا احراز هویت سطح ۲ شما باید تأیید شود.' }, { status: 403 })
  }

  const now = new Date()
  if (program.status !== 'OPEN' || now < program.registrationOpensAt || now > program.registrationClosesAt) {
    return NextResponse.json({ error: 'مهلت ثبت‌نام این برنامه باز نیست.' }, { status: 409 })
  }

  try {
    const application = await db.$transaction(async (tx) => {
      const current = await tx.itekafProgram.findUniqueOrThrow({ where: { id: program.id }, include: { organization: { select: { active: true } } } })
      const submittedAt = new Date()
      if (!current.organization.active || current.status !== 'OPEN' || submittedAt < current.registrationOpensAt || submittedAt > current.registrationClosesAt) {
        throw new Error('ITEKAF_REGISTRATION_CLOSED')
      }
      const currentMembership = await tx.registrationApplication.findUnique({
        where: { userId: session.user.id }, select: membershipSelect,
      })
      const currentIdentity = await getLevel2Identity(session.user.id)
      const currentOrgId = currentMembership?.organizationId ?? currentIdentity.organizationId
      if (!currentIdentity.approved || currentOrgId !== current.organizationId) {
        throw new Error('ITEKAF_LEVEL2_REQUIRED')
      }
      const previous = await tx.itekafApplication.findUnique({ where: { programId_userId: { programId: current.id, userId: session.user.id } }, select: { id: true, status: true } })
      if (previous && previous.status !== 'CANCELLED') throw new Error('ITEKAF_APPLICATION_EXISTS')
      const count = await tx.itekafApplication.count({ where: { programId: current.id, status: { in: [...OCCUPYING_APPLICATION_STATUSES] } } })
      const status: 'WAITLISTED' | 'PENDING' = current.capacity !== null && count >= current.capacity ? 'WAITLISTED' : 'PENDING'
      const data = { organizationId: current.organizationId, programId: current.id, userId: session.user.id, status, answers: parsed.data.answers, reviewNote: null, reviewedById: null, reviewedAt: null }
      return previous
        ? tx.itekafApplication.update({ where: { id: previous.id }, data, select: { id: true, status: true } })
        : tx.itekafApplication.create({ data, select: { id: true, status: true } })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ application }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message === 'ITEKAF_REGISTRATION_CLOSED') {
      return NextResponse.json({ error: 'مهلت ثبت‌نام این برنامه بسته شد؛ صفحه را تازه‌سازی کنید.' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_LEVEL2_REQUIRED') {
      return NextResponse.json({ error: 'احراز هویت سطح ۲ شما تأیید نشده یا مجموعه تغییر کرده است.' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_APPLICATION_EXISTS') {
      return NextResponse.json({ error: 'برای این برنامه قبلاً درخواست ثبت کرده‌اید.' }, { status: 409 })
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'برای این برنامه قبلاً درخواست ثبت کرده‌اید.' }, { status: 409 })
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') {
      return NextResponse.json({ error: 'ظرفیت در همین لحظه تغییر کرد؛ صفحه را تازه‌سازی کنید و دوباره تلاش کنید.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'ثبت درخواست با خطا روبه‌رو شد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
