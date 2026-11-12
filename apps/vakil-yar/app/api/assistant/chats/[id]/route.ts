import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

/** یک گفت‌وگو را فقط اگر به همین تنانت+عضو تعلق دارد برمی‌گرداند — در غیر این صورت null
 * (نه عضو دیگر همین دفتر می‌بیند، نه تنانت دیگر — مثل requireTenant در بقیه‌ی مسیرها). */
async function ownedChat(tenantId: string, membershipId: string, id: string) {
  return db.assistantChat.findFirst({ where: { id, tenantId, membershipId } })
}

/** GET /api/assistant/chats/[id] — گفت‌وگو + پیام‌هایش، برای بازکردن یک گفت‌وگوی قبلی از سایدبار. */
export async function GET(_req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  if (!user.membershipId) return NextResponse.json({ success: false, error: 'عضویت یافت نشد' }, { status: 400 })
  const { id } = await params

  const chat = await ownedChat(tenantId, user.membershipId, id)
  if (!chat) return NextResponse.json({ success: false, error: 'گفت‌وگو یافت نشد' }, { status: 404 })

  const messages = await db.assistantMessage.findMany({
    where: { chatId: chat.id },
    orderBy: { createdAt: 'asc' },
    select: { id: true, role: true, content: true, proposal: true, createdAt: true },
  })
  return NextResponse.json({ success: true, chat: { id: chat.id, title: chat.title }, messages })
}

/** PATCH /api/assistant/chats/[id] — تغییر نام (رنیم از سایدبار). */
export async function PATCH(req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  if (!user.membershipId) return NextResponse.json({ success: false, error: 'عضویت یافت نشد' }, { status: 400 })
  const { id } = await params

  const chat = await ownedChat(tenantId, user.membershipId, id)
  if (!chat) return NextResponse.json({ success: false, error: 'گفت‌وگو یافت نشد' }, { status: 404 })

  const body = (await req.json().catch(() => ({}))) as { title?: string }
  const title = (body.title || '').trim().slice(0, 120)
  if (!title) return NextResponse.json({ success: false, error: 'عنوان خالی است' }, { status: 400 })

  const updated = await db.assistantChat.update({ where: { id: chat.id }, data: { title } })
  return NextResponse.json({ success: true, chat: { id: updated.id, title: updated.title } })
}

/** DELETE /api/assistant/chats/[id] — پیام‌ها هم حذف می‌شوند (onDelete: Cascade در schema). */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  if (!user.membershipId) return NextResponse.json({ success: false, error: 'عضویت یافت نشد' }, { status: 400 })
  const { id } = await params

  const chat = await ownedChat(tenantId, user.membershipId, id)
  if (!chat) return NextResponse.json({ success: false, error: 'گفت‌وگو یافت نشد' }, { status: 404 })

  await db.assistantChat.delete({ where: { id: chat.id } })
  return NextResponse.json({ success: true })
}
