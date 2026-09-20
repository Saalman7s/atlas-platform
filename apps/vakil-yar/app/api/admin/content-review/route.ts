// صف بررسی مقالات — فقط PlatformAdmin با قابلیت content.review (رجوع به lib/auth/platform-admin.ts)
import { NextResponse } from 'next/server'
import { requirePlatformCapability } from '@/lib/auth/platform-admin'
import { db } from '@/lib/db'

export async function GET() {
  try {
    await requirePlatformCapability('content.review')
    const posts = await db.lawyerPost.findMany({
      where: { status: 'SUBMITTED' },
      include: { profile: { include: { user: true } } },
      orderBy: { updatedAt: 'asc' },
    })
    return NextResponse.json({ success: true, data: posts })
  } catch (error) {
    console.error('Content review queue error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در دریافت صف بررسی' }, { status: 403 })
  }
}
