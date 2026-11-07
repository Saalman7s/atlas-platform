// GET /api/notifications — the latest 10 for the sidebar bell (SMO-M36/F).
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { notificationScope, unauthorized } from './shared'

export const dynamic = 'force-dynamic'

const BELL_LIMIT = 10

export async function GET() {
  const where = await notificationScope()
  if (!where) return unauthorized()
  const items = await db.notification.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: BELL_LIMIT,
    select: { id: true, title: true, message: true, link: true, isRead: true, createdAt: true },
  })
  return NextResponse.json({ success: true, data: { items } })
}
