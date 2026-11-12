import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/**
 * GET /api/assistant/chats — فهرست گفت‌وگوهای دستیار همین عضو (VKL-M11)، برای
 * سایدبار دوم دستیار. هر عضو فقط گفت‌وگوهای خودش را می‌بیند (مثل ChecklistItem
 * شخصی) — عضو دیگر همین تنانت هم نمی‌بیند.
 */
export async function GET() {
  const { user, tenantId } = await requireTenant()
  if (!user.membershipId) return NextResponse.json({ success: false, error: 'عضویت یافت نشد' }, { status: 400 })

  const chats = await db.assistantChat.findMany({
    where: { tenantId, membershipId: user.membershipId },
    orderBy: { updatedAt: 'desc' },
    select: { id: true, title: true, createdAt: true, updatedAt: true },
    take: 100,
  })
  return NextResponse.json({ success: true, chats })
}

/** POST /api/assistant/chats — گفت‌وگوی تازه (دکمه‌ی «+» سایدبار). بدون پیام، بدون عنوان. */
export async function POST() {
  const { user, tenantId } = await requireTenant()
  if (!user.membershipId) return NextResponse.json({ success: false, error: 'عضویت یافت نشد' }, { status: 400 })

  const chat = await db.assistantChat.create({
    data: { tenantId, membershipId: user.membershipId },
    select: { id: true, title: true, createdAt: true, updatedAt: true },
  })
  return NextResponse.json({ success: true, chat })
}
