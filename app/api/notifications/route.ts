import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const unread = req.nextUrl.searchParams.get('unread')
  const items = await db.notification.findMany({
    where: { userId: user.id, ...(unread === 'true' ? { isRead: false } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return NextResponse.json({ success: true, data: items })
}
