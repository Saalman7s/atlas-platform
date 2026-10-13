// app/api/chat/[id] — read one conversation with its messages. چ‌ت۲'s read
// rule, enforced here (`lib/ai/authz.ts`): owner, or a workspace
// OWNER/ADMIN — anyone else gets 404, not 403 (a 403 would confirm the
// conversation exists).
import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { chatApiError } from '@/lib/ai/errors'
import { getConversationAccess } from '@/lib/ai/authz'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(chatApiError('not_found', 404), { status: 404 })

  const { id } = await params
  const access = await getConversationAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(chatApiError('not_found', 404), { status: 404 })
  }

  const messages = await db.chatMessage.findMany({
    where: { conversationId: access.conversation.id },
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json({
    conversation: access.conversation,
    messages,
    viewerIsOwner: access.kind === 'owner',
  })
}
