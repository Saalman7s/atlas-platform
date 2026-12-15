import { feed, invalidate } from '@/lib/messaging/transport'
import { NextResponse } from 'next/server'
import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'

export async function DELETE(_request: Request, context: { params: Promise<{ postId: string }> }) {
  const scope = await getClubScope()
  if (!scope) return NextResponse.json({ error: 'عضویت فعال در مجموعهٔ جاری لازم است.' }, { status: 403 })
  const { postId } = await context.params
  const post = await db.growthPost.findFirst({ where: { id: postId, organizationId: scope.organizationId, status: 'PUBLISHED' }, select: { id: true, authorId: true, clubId: true } })
  if (!post) return NextResponse.json({ error: 'نوشته پیدا نشد.' }, { status: 404 })
  const isOrgAdmin = scope.role === 'ADMIN' || scope.role === 'SUPER_ADMIN'
  const isClubManager = post.clubId ? await db.growthClubMember.findFirst({ where: { clubId: post.clubId, userId: scope.userId, status: 'ACTIVE', role: { in: ['OWNER', 'MANAGER'] } }, select: { id: true } }) : null
  if (post.authorId !== scope.userId && !isOrgAdmin && !isClubManager) return NextResponse.json({ error: 'فقط نویسنده یا مدیر مجاز می‌تواند نوشته را پنهان کند.' }, { status: 403 })
  await db.growthPost.update({ where: { id: post.id }, data: { status: 'HIDDEN' } })
  await invalidate([feed(scope.organizationId, post.clubId)])
  return NextResponse.json({ success: true })
}
