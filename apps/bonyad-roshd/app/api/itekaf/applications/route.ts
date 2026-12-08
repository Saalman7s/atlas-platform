import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

const applicationSchema = z.object({
  programId: z.string().min(1),
  answers: z.object({
    emergencyContact: z.string().trim().min(10).max(15),
    healthNotes: z.string().trim().max(500).optional().default(''),
    firstParticipation: z.boolean(),
    commitments: z.boolean().refine(Boolean, 'تأیید مقررات برنامه الزامی است.'),
  }),
})

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'برای ادامه وارد حساب شوید.' }, { status: 401 })

  const [programs, applications] = await Promise.all([
    db.itekafProgram.findMany({
      where: { status: { in: ['OPEN', 'CLOSED'] }, organization: { active: true } },
      orderBy: { startsAt: 'asc' },
      select: {
        id: true, organizationId: true, title: true, description: true, location: true,
        startsAt: true, endsAt: true, registrationOpensAt: true, registrationClosesAt: true, capacity: true, status: true,
        organization: { select: { name: true } },
        _count: { select: { applications: { where: { status: { in: ['PENDING', 'APPROVED'] } } } } },
      },
    }),
    db.itekafApplication.findMany({ where: { userId: session.user.id }, select: { programId: true, status: true, reviewNote: true } }),
  ])
  const now = new Date()
  return NextResponse.json({
    programs: programs.map((program) => ({
      ...program,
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
    select: { organizationId: true, status: true, wantsItekaf: true },
  })
  if (membershipApplication?.organizationId !== program.organizationId || membershipApplication.status !== 'APPROVED' || !membershipApplication.wantsItekaf) {
    return NextResponse.json({ error: 'برای ثبت‌نام، عضویت تأییدشده و درخواست اعتکاف در همین مجموعه لازم است.' }, { status: 403 })
  }

  const now = new Date()
  if (program.status !== 'OPEN' || now < program.registrationOpensAt || now > program.registrationClosesAt) {
    return NextResponse.json({ error: 'مهلت ثبت‌نام این برنامه باز نیست.' }, { status: 409 })
  }

  try {
    const application = await db.$transaction(async (tx) => {
      const current = await tx.itekafProgram.findUniqueOrThrow({ where: { id: program.id } })
      const count = await tx.itekafApplication.count({ where: { programId: current.id, status: { in: ['PENDING', 'APPROVED'] } } })
      const status = current.capacity !== null && count >= current.capacity ? 'WAITLISTED' : 'PENDING'
      return tx.itekafApplication.create({
        data: { organizationId: current.organizationId, programId: current.id, userId: session.user.id, status, answers: parsed.data.answers },
        select: { id: true, status: true },
      })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ application }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'برای این برنامه قبلاً درخواست ثبت کرده‌اید.' }, { status: 409 })
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') {
      return NextResponse.json({ error: 'ظرفیت در همین لحظه تغییر کرد؛ صفحه را تازه‌سازی کنید و دوباره تلاش کنید.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'ثبت درخواست با خطا روبه‌رو شد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
