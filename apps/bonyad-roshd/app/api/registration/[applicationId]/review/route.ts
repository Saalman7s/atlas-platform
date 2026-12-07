import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { authOptions } from '@/lib/auth'
import { db, Role } from '@/lib/db'

const schema = z.object({ status: z.enum(['APPROVED', 'REJECTED']), note: z.string().trim().max(1000).optional() })

export async function POST(request: Request, { params }: { params: Promise<{ applicationId: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !session.user.organizationId) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
  if (session.user.role !== Role.ADMIN && session.user.role !== Role.SUPER_ADMIN) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'وضعیت بررسی معتبر نیست.' }, { status: 422 })
  const { applicationId } = await params
  const application = await db.registrationApplication.findFirst({ where: { id: applicationId, organizationId: session.user.organizationId }, select: { id: true, userId: true, organizationId: true, status: true } })
  if (!application) return NextResponse.json({ error: 'درخواست پیدا نشد.' }, { status: 404 })
  if (application.status !== 'PENDING') return NextResponse.json({ error: 'این درخواست قبلاً بررسی شده است.' }, { status: 409 })

  await db.$transaction(async (transaction) => {
    const updated = await transaction.registrationApplication.updateMany({
      where: { id: application.id, status: 'PENDING' },
      data: { status: parsed.data.status, reviewNote: parsed.data.note || null, reviewedById: session.user.id, reviewedAt: new Date() },
    })
    if (!updated.count) throw new Error('ALREADY_REVIEWED')
    if (parsed.data.status === 'APPROVED') {
      await transaction.organizationMembership.upsert({
        where: { userId_organizationId: { userId: application.userId, organizationId: application.organizationId } },
        update: { active: true, role: Role.OPERATOR },
        create: { userId: application.userId, organizationId: application.organizationId, role: Role.OPERATOR, active: true },
      })
      await transaction.user.updateMany({
        where: { id: application.userId, organizationId: null },
        data: { organizationId: application.organizationId },
      })
    }
  })
  return NextResponse.json({ success: true })
}
