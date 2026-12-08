import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { reportDecisionSchema } from '@/bonyad/lib/explore/reports'
import { db } from '@/bonyad/lib/db'

export async function PATCH(request: Request, context: { params: Promise<{ reportId: string }> }) {
  const scope = await getClubScope()
  if (!scope || !['ADMIN', 'SUPER_ADMIN'].includes(scope.role)) return NextResponse.json({ error: 'رسیدگی به گزارش دسترسی مدیر سازمان می‌خواهد.' }, { status: 403 })
  const { reportId } = await context.params
  const parsed = reportDecisionSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'تصمیم رسیدگی معتبر نیست.' }, { status: 422 })

  try {
    await db.$transaction(async (tx) => {
      const report = await tx.growthPostReport.findFirst({
        where: { id: reportId, organizationId: scope.organizationId, status: 'OPEN' },
        select: { id: true, postId: true },
      })
      if (!report) throw new Error('REPORT_NOT_OPEN')

      const reviewedAt = new Date()
      if (parsed.data.decision === 'HIDE_POST') {
        await tx.growthPost.updateMany({ where: { id: report.postId, organizationId: scope.organizationId, status: 'PUBLISHED' }, data: { status: 'HIDDEN' } })
        await tx.growthPostReport.updateMany({
          where: { postId: report.postId, organizationId: scope.organizationId, status: 'OPEN' },
          data: { status: 'ACTIONED', reviewNote: parsed.data.reviewNote || null, reviewedById: scope.userId, reviewedAt },
        })
      } else {
        const updated = await tx.growthPostReport.updateMany({
          where: { id: report.id, organizationId: scope.organizationId, status: 'OPEN' },
          data: { status: 'DISMISSED', reviewNote: parsed.data.reviewNote || null, reviewedById: scope.userId, reviewedAt },
        })
        if (!updated.count) throw new Error('REPORT_NOT_OPEN')
      }
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof Error && error.message === 'REPORT_NOT_OPEN') return NextResponse.json({ error: 'این گزارش پیدا نشد یا قبلاً بسته شده است.' }, { status: 409 })
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2034') return NextResponse.json({ error: 'گزارش هم‌زمان بررسی شد؛ فهرست را تازه‌سازی کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'رسیدگی به گزارش انجام نشد.' }, { status: 500 })
  }
}
