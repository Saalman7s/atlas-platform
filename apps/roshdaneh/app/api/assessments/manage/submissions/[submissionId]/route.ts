import { z } from 'zod'
import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

const schema = z.object({ score: z.number().int().min(0).max(100), reviewNote: z.string().trim().max(1000).optional().default('') })

export async function PATCH(request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const scope = await getClubScope()
  if (!scope || !['ADMIN', 'SUPER_ADMIN'].includes(scope.role)) return NextResponse.json({ error: 'بازبینی ارزیابی دسترسی مدیر سازمان می‌خواهد.' }, { status: 403 })
  const { submissionId } = await context.params
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'امتیاز معتبر نیست.' }, { status: 422 })
  const submission = await db.growthAssessmentSubmission.findFirst({ where: { id: submissionId, organizationId: scope.organizationId }, select: { id: true } })
  if (!submission) return NextResponse.json({ error: 'پاسخ ارزیابی در سازمان جاری پیدا نشد.' }, { status: 404 })
  const updated = await db.growthAssessmentSubmission.update({
    where: { id: submission.id },
    data: { status: 'REVIEWED', score: parsed.data.score, reviewNote: parsed.data.reviewNote || null, reviewerId: scope.userId, reviewedAt: new Date() },
    select: { id: true, status: true, score: true, reviewNote: true, reviewedAt: true },
  })
  return NextResponse.json({ submission: updated })
}
