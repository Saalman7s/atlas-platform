import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/current-user'
import { generateNotifications } from '@/lib/notifications/generate'

export async function POST() {
  try {
    const user = await requireAuth()
    await generateNotifications(user.id)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
  }
}
