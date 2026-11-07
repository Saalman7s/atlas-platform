// GET /api/notifications/unread-count — the sidebar bell's badge (SMO-M36/F).
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { notificationScope, unauthorized } from '../shared'

export const dynamic = 'force-dynamic'

export async function GET() {
  const where = await notificationScope()
  if (!where) return unauthorized()
  const count = await db.notification.count({ where: { ...where, isRead: false } })
  return NextResponse.json({ success: true, data: { count } })
}
