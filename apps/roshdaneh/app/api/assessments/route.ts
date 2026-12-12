import { getClubScope, hasApprovedOrganizationAccess } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const isAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'
  if (!isAdmin && !await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)) return NextResponse.json({ error: 'درخواست عضویت مجموعه باید تأیید شده باشد.' }, { status: 403 })
  const assessments = await db.growthAssessment.findMany({
    where: { organizationId: scope.organizationId, OR: [{ status: 'PUBLISHED' }, { submissions: { some: { userId: scope.userId } } }] }, orderBy: { createdAt: 'desc' },
    select: {
      id: true, title: true, description: true, createdAt: true,
      questions: { orderBy: { order: 'asc' }, select: { id: true, prompt: true, dimension: true, type: true, order: true } },
      submissions: { where: { userId: scope.userId }, select: { id: true, status: true, score: true, reviewNote: true, submittedAt: true, reviewedAt: true, answers: { select: { questionId: true, value: true } } } },
    },
  })
  return NextResponse.json({ assessments })
}
