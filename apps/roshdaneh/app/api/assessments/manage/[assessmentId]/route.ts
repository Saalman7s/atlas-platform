import { z } from 'zod'
import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

const schema = z.object({ status: z.enum(['DRAFT', 'PUBLISHED', 'CLOSED']) })

export async function PATCH(request: Request, context: { params: Promise<{ assessmentId: string }> }) {
  const scope = await getClubScope()
  if (!scope || !['ADMIN', 'SUPER_ADMIN'].includes(scope.role)) return NextResponse.json({ error: 'مدیریت ارزیابی دسترسی مدیر سازمان می‌خواهد.' }, { status: 403 })
  const { assessmentId } = await context.params
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'وضعیت ارزیابی معتبر نیست.' }, { status: 422 })
  const assessment = await db.growthAssessment.findFirst({ where: { id: assessmentId, organizationId: scope.organizationId }, select: { id: true } })
  if (!assessment) return NextResponse.json({ error: 'ارزیابی در سازمان جاری پیدا نشد.' }, { status: 404 })
  const updated = await db.growthAssessment.update({ where: { id: assessment.id }, data: { status: parsed.data.status }, select: { id: true, status: true } })
  return NextResponse.json({ assessment: updated })
}
