import { activeFile, fileError, StorageUnavailable, verifiedBuffer } from '@/lib/storage'
import { identityBinding } from '@/lib/storage/domain'
import { NextResponse } from 'next/server'
import { db, Role } from '@/bonyad/lib/db'
import { canAccessOrganization, getClubScope, registrationReviewView } from '@/bonyad/lib/clubs/access'
import { hasIdentityEvidence, registrationReviewSchema } from '@/bonyad/lib/registration-review'
import { hasItekafClubAccess } from '@/bonyad/lib/itekaf/eligibility'
import { auditFoundation, beginFoundationChange } from '@/lib/governance/foundation-admin'
import { GovernanceError, governanceResponse } from '@/lib/governance/errors'

export async function POST(request: Request, { params }: { params: Promise<{ applicationId: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
  const body = await request.json().catch(() => null)
  const parsed = registrationReviewSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'وضعیت بررسی معتبر نیست.' }, { status: 422 })
  const { applicationId } = await params
  try {
    if (!scope.levelTwoVerified) throw new GovernanceError('L2_REQUIRED')
    if (!canAccessOrganization(scope, registrationReviewView)) throw new GovernanceError('FORBIDDEN')
    const subject = await db.registrationApplication.findFirst({
      where: { id: applicationId, organizationId: scope.organizationId, status: 'PENDING' }, select: { userId: true, identityDocumentFileId: true, identityDocumentMime: true },
    })
    if (!subject) throw new Error('APPLICATION_NOT_PENDING')
    if (subject.userId === scope.userId) throw new GovernanceError('SELF_ACTION')
    const approval = parsed.data.status === 'APPROVED'
    const verify = await beginFoundationChange(scope.userId, scope.organizationId, body?.reauthPassword,
      { action: approval ? 'approve' : 'reject', resource: 'registration-review' }, { subjectId: subject.userId })
    // Verify object integrity before opening the serializable transaction. Pin its ID on re-read.
    if (approval && subject.identityDocumentFileId) {
      const file = await activeFile(subject.identityDocumentFileId, identityBinding(subject.userId, scope.organizationId))
      if (!file || file.mime !== subject.identityDocumentMime || !hasIdentityEvidence(await verifiedBuffer(file), file.mime)) {
        throw new Error('IDENTITY_DOCUMENT_MISSING')
      }
    }
    await db.$transaction(async (transaction) => {
      const actor = await verify(transaction)
      const application = await transaction.registrationApplication.findFirst({
        where: { id: applicationId, userId: subject.userId, identityDocumentFileId: subject.identityDocumentFileId, organizationId: actor.organizationId, status: 'PENDING' },
        select: { id: true, userId: true, organizationId: true, identityDocument: true, identityDocumentMime: true, wantsItekaf: true, clubs: true },
      })
      if (!application) throw new Error('APPLICATION_NOT_PENDING')
      if (approval && !subject.identityDocumentFileId && !hasIdentityEvidence(application.identityDocument, application.identityDocumentMime)) throw new Error('IDENTITY_DOCUMENT_MISSING')
      if (approval && application.wantsItekaf && hasItekafClubAccess(application.clubs) && !parsed.data.clubMembershipVerified) {
        throw new Error('ITEKAF_CLUB_UNVERIFIED')
      }
      const updated = await transaction.registrationApplication.updateMany({
        where: { id: application.id, organizationId: actor.organizationId, status: 'PENDING' },
        data: { status: parsed.data.status, reviewNote: parsed.data.note || null, reviewedById: actor.userId, reviewedAt: new Date() },
      })
      if (!updated.count) throw new Error('APPLICATION_NOT_PENDING')
      if (approval) {
        await transaction.organizationMembership.upsert({
          where: { userId_organizationId: { userId: application.userId, organizationId: application.organizationId } },
          update: {}, create: { userId: application.userId, organizationId: application.organizationId, role: Role.OPERATOR, active: true },
        })
        await transaction.user.updateMany({ where: { id: application.userId, organizationId: null }, data: { organizationId: application.organizationId } })
      }
      await auditFoundation(transaction, actor, application.userId, approval ? 'LEVEL_TWO_APPROVE' : 'LEVEL_TWO_REJECT', { applicationId })
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    if (error instanceof StorageUnavailable) return fileError(error)
    const denied = governanceResponse(error)
    if (denied) return denied
    if (error instanceof Error && error.message === 'IDENTITY_DOCUMENT_MISSING') {
      return NextResponse.json({ error: 'مدرک هویتی معتبر موجود نیست.' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'ITEKAF_CLUB_UNVERIFIED') {
      return NextResponse.json({ error: 'ابتدا عضویت واقعی متقاضی در باشگاه انتخابی را بررسی کنید.' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'APPLICATION_NOT_PENDING') {
      return NextResponse.json({ error: 'درخواست پیدا نشد یا قبلاً بررسی شده است.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'ثبت نتیجهٔ بررسی انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}
