import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'

export async function PATCH() {
  try {
    const user = await requireAuth()
    await db.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
  }
}
