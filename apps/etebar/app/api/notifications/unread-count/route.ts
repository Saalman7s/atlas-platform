import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const user = await requireAuth()
    const count = await db.notification.count({
      where: { userId: user.id, isRead: false },
    })
    return NextResponse.json({ success: true, data: { count } })
  } catch {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
  }
}
