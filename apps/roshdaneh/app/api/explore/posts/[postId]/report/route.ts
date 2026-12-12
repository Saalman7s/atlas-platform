import { NextResponse } from 'next/server'
import { accessiblePost } from '@/bonyad/lib/explore/access'
import { reportInputSchema } from '@/bonyad/lib/explore/reports'
import { db } from '@/bonyad/lib/db'

export async function POST(request: Request, context: { params: Promise<{ postId: string }> }) {
  const { postId } = await context.params
  const access = await accessiblePost(postId)
  if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })
  if (access.post.authorId === access.scope.userId) return NextResponse.json({ error: 'نمی‌توانید نوشتهٔ خودتان را گزارش کنید.' }, { status: 422 })

  const parsed = reportInputSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات گزارش معتبر نیست.' }, { status: 422 })
  const recent = await db.growthPostReport.count({ where: { reporterId: access.scope.userId, createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) } } })
  if (recent >= 10) return NextResponse.json({ error: 'تعداد گزارش‌های شما در این بازه به سقف مجاز رسیده است.' }, { status: 429, headers: { 'Retry-After': '3600' } })

  try {
    const report = await db.growthPostReport.create({
      data: {
        organizationId: access.scope.organizationId,
        postId: access.post.id,
        reporterId: access.scope.userId,
        reason: parsed.data.reason,
        details: parsed.data.details || null,
      },
      select: { id: true, status: true, createdAt: true },
    })
    return NextResponse.json({ report }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'برای این نوشته قبلاً گزارش ثبت کرده‌اید.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'ثبت گزارش انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
