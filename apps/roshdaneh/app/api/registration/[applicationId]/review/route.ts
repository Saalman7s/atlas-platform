import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db, Role } from '@/bonyad/lib/db'
import { hasIdentityEvidence, registrationReviewSchema } from '@/bonyad/lib/registration-review'
import { hasItekafClubAccess } from '@/bonyad/lib/itekaf/eligibility'

export async function POST(request: Request, { params }: { params: Promise<{ applicationId: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !session.user.organizationId) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
  if (session.user.role !== Role.ADMIN && session.user.role !== Role.SUPER_ADMIN) return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
  const parsed = registrationReviewSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'وضعیت بررسی معتبر نیست.' }, { status: 422 })
  const { applicationId } = await params
  try {
    await db.$transaction(async (transaction) => {
      const application = await transaction.registrationApplication.findFirst({
        where: { id: applicationId, organizationId: session.user.organizationId, status: 'PENDING' },
        select: { id: true, userId: true, organizationId: true, identityDocument: true, identityDocumentMime: true, wantsItekaf: true, clubs: true },
      })
      if (!application) throw new Error('APPLICATION_NOT_PENDING')
      if (parsed.data.status === 'APPROVED' && !hasIdentityEvidence(application.identityDocument, application.identityDocumentMime)) {
        throw new Error('IDENTITY_DOCUMENT_MISSING')
      }
      if (parsed.data.status === 'APPROVED' && application.wantsItekaf && hasItekafClubAccess(application.clubs) && !parsed.data.clubMembershipVerified) {
        throw new Error('ITEKAF_CLUB_UNVERIFIED')
      }

      const reviewedAt = new Date()
      const updated = await transaction.registrationApplication.updateMany({
        where: { id: application.id, organizationId: application.organizationId, status: 'PENDING' },
        data: { status: parsed.data.status, reviewNote: parsed.data.note || null, reviewedById: session.user.id, reviewedAt },
      })
      if (!updated.count) throw new Error('APPLICATION_NOT_PENDING')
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
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    if (error instanceof Error && error.message === 'IDENTITY_DOCUMENT_MISSING') {
      return NextResponse.json({ error: 'مدرک هویتی موجود نیست؛ این درخواست را نمی‌توان تأیید کرد.' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_CLUB_UNVERIFIED') {
      return NextResponse.json({ error: 'برای تأیید پیش‌ثبت‌نام اعتکاف، عضویت واقعی متقاضی در باشگاه انتخابی را نیز بررسی کنید.' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'APPLICATION_NOT_PENDING') {
      return NextResponse.json({ error: 'درخواست پیدا نشد یا قبلاً بررسی شده است.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'ثبت نتیجهٔ بررسی انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
