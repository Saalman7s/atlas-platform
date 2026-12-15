import { feed, invalidate } from '@/lib/messaging/transport'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { accessiblePost } from '@/bonyad/lib/explore/access'
import { db } from '@/bonyad/lib/db'

const schema = z.object({ content: z.string().trim().min(1).max(1000) })

export async function POST(request: Request, context: { params: Promise<{ postId: string }> }) {
  const { postId } = await context.params
  const access = await accessiblePost(postId)
  if ('error' in access) return NextResponse.json({ error: access.error }, { status: access.status })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'دیدگاه معتبر نیست.' }, { status: 422 })
  const recentComments = await db.growthPostComment.count({ where: { authorId: access.scope.userId, createdAt: { gte: new Date(Date.now() - 60_000) } } })
  if (recentComments >= 20) return NextResponse.json({ error: 'برای ثبت دیدگاه‌های بیشتر کمی صبر کنید.' }, { status: 429, headers: { 'Retry-After': '60' } })
  const comment = await db.growthPostComment.create({
    data: { postId: access.post.id, authorId: access.scope.userId, content: parsed.data.content },
    select: { id: true, content: true, createdAt: true, author: { select: { id: true, name: true } } },
  })
  await invalidate([feed(access.scope.organizationId, access.post.clubId)])
  return NextResponse.json({ comment }, { status: 201 })
}
