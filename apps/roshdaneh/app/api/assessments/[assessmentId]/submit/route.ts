import { z } from 'zod'
import { NextResponse } from 'next/server'
import { getClubScope, hasApprovedOrganizationAccess } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

const schema = z.object({ answers: z.array(z.object({ questionId: z.string().min(1), value: z.string().max(1000) })).max(20) })

export async function POST(request: Request, context: { params: Promise<{ assessmentId: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const isAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'
  if (!isAdmin && !await hasApprovedOrganizationAccess(scope.userId, scope.organizationId)) return NextResponse.json({ error: 'درخواست عضویت مجموعه باید تأیید شده باشد.' }, { status: 403 })
  const { assessmentId } = await context.params
  const assessment = await db.growthAssessment.findFirst({ where: { id: assessmentId, organizationId: scope.organizationId, status: 'PUBLISHED' }, select: { id: true } })
  if (!assessment) return NextResponse.json({ error: 'ارزیابی منتشرشده‌ای پیدا نشد.' }, { status: 404 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'پاسخ‌های ارزیابی معتبر نیست.' }, { status: 422 })
  const questions = await db.growthAssessmentQuestion.findMany({ where: { assessmentId }, orderBy: { order: 'asc' }, select: { id: true, type: true } })
  const answers = parsed.data.answers
  if (answers.length !== questions.length || new Set(answers.map((answer) => answer.questionId)).size !== questions.length || questions.some((question) => !answers.some((answer) => answer.questionId === question.id))) {
    return NextResponse.json({ error: 'به همهٔ پرسش‌ها پاسخ دهید.' }, { status: 422 })
  }
  for (const question of questions) {
    const value = answers.find((answer) => answer.questionId === question.id)?.value.trim() || ''
    if (!value) return NextResponse.json({ error: 'پاسخ خالی قابل ثبت نیست.' }, { status: 422 })
    if (question.type === 'RATING' && (!/^[1-5]$/.test(value))) return NextResponse.json({ error: 'امتیاز هر پرسش باید بین ۱ تا ۵ باشد.' }, { status: 422 })
  }
  try {
    const submission = await db.$transaction(async (tx) => {
      const current = await tx.growthAssessment.findFirst({ where: { id: assessmentId, organizationId: scope.organizationId, status: 'PUBLISHED' }, select: { id: true } })
      if (!current) throw new Error('ASSESSMENT_CLOSED')
      return tx.growthAssessmentSubmission.create({
        data: {
          organizationId: scope.organizationId, assessmentId: current.id, userId: scope.userId,
          answers: { create: answers.map((answer) => ({ questionId: answer.questionId, value: answer.value.trim() })) },
        }, select: { id: true, status: true, submittedAt: true },
      })
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ submission }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.message === 'ASSESSMENT_CLOSED') return NextResponse.json({ error: 'مهلت این ارزیابی به پایان رسیده است.' }, { status: 409 })
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') return NextResponse.json({ error: 'پاسخ این ارزیابی را قبلاً ثبت کرده‌اید.' }, { status: 409 })
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') return NextResponse.json({ error: 'وضعیت ارزیابی هم‌زمان تغییر کرد؛ دوباره بارگذاری کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'ثبت پاسخ انجام نشد.' }, { status: 500 })
  }
}
