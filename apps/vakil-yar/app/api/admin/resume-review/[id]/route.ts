import { NextRequest, NextResponse } from 'next/server'
import { requirePlatformCapability } from '@/lib/auth/platform-admin'
import { approveProfile, rejectProfile } from '@/lib/resume/profile-service'
import { rejectProfileSchema } from '@/lib/validations/resume'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePlatformCapability('profile.review')
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const action = body?.action as 'approve' | 'reject' | undefined

    if (action === 'approve') {
      const profile = await approveProfile(id, user.id)
      return NextResponse.json({ success: true, data: profile })
    }

    if (action === 'reject') {
      const parsed = rejectProfileSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'دلیل رد الزامی است' }, { status: 400 })
      }
      const profile = await rejectProfile(id, user.id, parsed.data.reason)
      return NextResponse.json({ success: true, data: profile })
    }

    return NextResponse.json({ success: false, error: 'action نامعتبر است' }, { status: 400 })
  } catch (error) {
    console.error('Resume review action error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در ثبت بررسی' }, { status: 403 })
  }
}
