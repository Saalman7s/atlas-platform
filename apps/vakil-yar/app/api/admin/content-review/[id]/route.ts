import { NextRequest, NextResponse } from 'next/server'
import { requirePlatformCapability } from '@/lib/auth/platform-admin'
import { approvePost, rejectPost } from '@/lib/content/post-service'
import { rejectPostSchema } from '@/lib/validations/post'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requirePlatformCapability('content.review')
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const action = body?.action as 'approve' | 'reject' | undefined

    if (action === 'approve') {
      const post = await approvePost(id, user.id)
      return NextResponse.json({ success: true, data: post })
    }

    if (action === 'reject') {
      const parsed = rejectPostSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'دلیل رد الزامی است' }, { status: 400 })
      }
      const post = await rejectPost(id, user.id, parsed.data.reason)
      return NextResponse.json({ success: true, data: post })
    }

    return NextResponse.json({ success: false, error: 'action نامعتبر است' }, { status: 400 })
  } catch (error) {
    console.error('Content review action error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در ثبت بررسی' }, { status: 403 })
  }
}
