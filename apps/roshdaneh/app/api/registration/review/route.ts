import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db, Role } from '@/bonyad/lib/db'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id || !session.user.organizationId || (session.user.role !== Role.ADMIN && session.user.role !== Role.SUPER_ADMIN)) {
    return NextResponse.json({ error: 'FORBIDDEN' }, { status: 403 })
  }
  const applications = await db.registrationApplication.findMany({
    where: { organizationId: session.user.organizationId },
    orderBy: { createdAt: 'asc' },
    select: { id: true, nationalCode: true, gender: true, membershipKind: true, clubs: true, membershipReason: true, wantsSpecialAccess: true, wantsItekaf: true, identityDocumentMime: true, status: true, reviewNote: true, reviewedById: true, reviewedAt: true, createdAt: true, user: { select: { name: true, phone: true } } },
  })
  const reviewers = await db.user.findMany({ where: { id: { in: applications.map((item) => item.reviewedById).filter((id): id is string => Boolean(id)) } }, select: { id: true, name: true } })
  const reviewerNames = new Map(reviewers.map((reviewer) => [reviewer.id, reviewer.name]))
  return NextResponse.json({ applications: applications.map((item) => ({ ...item, reviewerName: item.reviewedById ? reviewerNames.get(item.reviewedById) || null : null })) })
}
