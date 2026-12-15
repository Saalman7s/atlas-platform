import { feed, invalidate } from '@/lib/messaging/transport'
import { NextResponse } from 'next/server'
import { accessiblePost } from '@/bonyad/lib/explore/access'
import { db } from '@/bonyad/lib/db'

export async function POST(_request: Request, context: { params: Promise<{ postId: string }> }) {
  const { postId } = await context.params
  const access = await accessiblePost(postId)
  if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })
  try {
    const liked = await db.$transaction(async (tx) => {
      const existing = await tx.growthPostReaction.findUnique({ where: { postId_userId: { postId: access.post.id, userId: access.scope.userId } }, select: { id: true } })
      if (existing) { await tx.growthPostReaction.delete({ where: { id: existing.id } }); return false }
      await tx.growthPostReaction.create({ data: { postId: access.post.id, userId: access.scope.userId } })
      return true
    }, { isolationLevel: 'Serializable' })
    const count = await db.growthPostReaction.count({ where: { postId: access.post.id } })
    await invalidate([feed(access.scope.organizationId, access.post.clubId)])
    return NextResponse.json({ liked, count })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && ['P2002', 'P2034'].includes(String(error.code))) return NextResponse.json({ error: 'واکنش هم‌زمان تغییر کرد؛ دوباره تلاش کنید.' }, { status: 409 })
    return NextResponse.json({ error: 'ثبت واکنش انجام نشد.' }, { status: 500 })
  }
}
