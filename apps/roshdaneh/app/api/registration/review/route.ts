import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/bonyad/lib/auth'
import { db } from '@/bonyad/lib/db'
import { getItekafManagerScope } from '@/bonyad/lib/itekaf/access'

export async function GET() {
  const manager = await getItekafManagerScope()
  if (!manager) return NextResponse.json({ error: 'دسترسی راهبر اپ لازم است.' }, { status: 403 })

  const [applications, registrations] = await Promise.all([
    db.registrationApplication.findMany({
      where: { organizationId: manager.organizationId },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true, nationalCode: true, gender: true, membershipKind: true, clubs: true,
        membershipReason: true, wantsSpecialAccess: true, wantsItekaf: true, identityDocumentMime: true,
        status: true, reviewNote: true, reviewedById: true, reviewedAt: true, createdAt: true,
        user: { select: { name: true, phone: true } },
      },
    }),
    db.registrationApplication.findMany({
      where: { organizationId: manager.organizationId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, status: true, clubs: true, membershipKind: true, createdAt: true, wantsItekaf: true, user: { select: { id: true, name: true, phone: true } } },
    }),
  ])
  const reviewers = await db.user.findMany({ where: { id: { in: applications.map((item) => item.reviewedById).filter((id): id is string => Boolean(id)) } }, select: { id: true, name: true } })
  const reviewerNames = new Map(reviewers.map((reviewer) => [reviewer.id, reviewer.name]))
  return NextResponse.json({
    applications: applications.map((item) => ({ ...item, reviewerName: item.reviewedById ? reviewerNames.get(item.reviewedById) || null : null })),
    registrations,
  })
}
