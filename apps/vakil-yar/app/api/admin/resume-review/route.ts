// صف بررسی رزومه — فقط PlatformAdmin با قابلیت profile.review (رجوع به lib/auth/platform-admin.ts)
import { NextResponse } from 'next/server'
import { requirePlatformCapability } from '@/lib/auth/platform-admin'
import { db } from '@/lib/db'

export async function GET() {
  try {
    await requirePlatformCapability('profile.review')
    const profiles = await db.lawyerProfile.findMany({
      where: { status: 'SUBMITTED' },
      include: { user: true, specialties: true },
      orderBy: { updatedAt: 'asc' },
    })
    return NextResponse.json({ success: true, data: profiles })
  } catch (error) {
    console.error('Resume review queue error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در دریافت صف بررسی' }, { status: 403 })
  }
}
