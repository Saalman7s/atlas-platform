import { NextResponse } from 'next/server'
import { db } from '@/bonyad/lib/db'
import { canAccessOrganization, getClubScope, registrationReviewView } from '@/bonyad/lib/clubs/access'

export async function GET() {
  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, registrationReviewView)) return NextResponse.json({ error: 'اختیار بررسی مدارک لازم است.' }, { status: 403 })

  const applications = await db.registrationApplication.findMany({
    where: { organizationId: scope.organizationId },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true, nationalCode: true, gender: true, membershipKind: true, clubs: true,
      membershipReason: true, wantsSpecialAccess: true, wantsItekaf: true, identityDocumentMime: true,
      status: true, reviewNote: true, reviewedById: true, reviewedAt: true, createdAt: true,
      user: { select: { id: true, name: true, phone: true } },
    },
  })
  const reviewerIds = [...new Set(applications.flatMap(({ reviewedById }) => reviewedById ? [reviewedById] : []))]
  const reviewers = reviewerIds.length ? await db.user.findMany({ where: { id: { in: reviewerIds } }, select: { id: true, name: true } }) : []
  const reviewerNames = new Map(reviewers.map(({ id, name }) => [id, name]))
  return NextResponse.json({
    applications: applications.map((item) => ({ ...item, reviewerName: item.reviewedById ? reviewerNames.get(item.reviewedById) ?? null : null })),
    registrations: [...applications].reverse().map(({ id, status, clubs, membershipKind, createdAt, wantsItekaf, user }) => (
      { id, status, clubs, membershipKind, createdAt, wantsItekaf, user }
    )),
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}
