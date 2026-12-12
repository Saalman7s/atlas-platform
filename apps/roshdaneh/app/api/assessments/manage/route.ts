import { z } from 'zod'
import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

const schema = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().max(1000).optional().default(''),
  status: z.enum(['DRAFT', 'PUBLISHED']),
  questions: z.array(z.object({ prompt: z.string().trim().min(5).max(500), dimension: z.string().trim().max(100).optional().default(''), type: z.enum(['RATING', 'TEXT']) })).min(2).max(20),
})

export async function GET() {
  const scope = await getClubScope()
  if (!scope || !['ADMIN', 'SUPER_ADMIN'].includes(scope.role)) return NextResponse.json({ error: 'مدیریت ارزیابی دسترسی مدیر سازمان می‌خواهد.' }, { status: 403 })
  const assessments = await db.growthAssessment.findMany({
    where: { organizationId: scope.organizationId }, orderBy: { createdAt: 'desc' },
    include: {
      questions: { orderBy: { order: 'asc' } },
      submissions: {
        orderBy: { submittedAt: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
          answers: {
            orderBy: { question: { order: 'asc' } },
            include: { question: { select: { prompt: true, dimension: true, type: true, order: true } } },
          },
        },
      },
    },
  })
  return NextResponse.json({ assessments })
}

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope || !['ADMIN', 'SUPER_ADMIN'].includes(scope.role)) return NextResponse.json({ error: 'مدیریت ارزیابی دسترسی مدیر سازمان می‌خواهد.' }, { status: 403 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات ارزیابی معتبر نیست.' }, { status: 422 })
  const assessment = await db.growthAssessment.create({
    data: {
      organizationId: scope.organizationId, createdById: scope.userId, title: parsed.data.title,
      description: parsed.data.description || null, status: parsed.data.status,
      questions: { create: parsed.data.questions.map((question, order) => ({ ...question, dimension: question.dimension || null, order })) },
    }, select: { id: true, title: true, status: true },
  })
  return NextResponse.json({ assessment }, { status: 201 })
}
