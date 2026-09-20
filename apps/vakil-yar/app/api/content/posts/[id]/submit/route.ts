import { NextRequest, NextResponse } from 'next/server'
import { requireTenant, can } from '@/lib/current-user'
import { getOrCreateDraftProfile } from '@/lib/resume/profile-service'
import { submitPostForReview, PostValidationError } from '@/lib/content/post-service'

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requireTenant()
    if (!(await can(user, 'document.archive.manage'))) throw new Error('FORBIDDEN')
    const { id } = await params
    const profile = await getOrCreateDraftProfile(user.id, user.name)
    const post = await submitPostForReview(profile.id, id)
    return NextResponse.json({ success: true, data: post })
  } catch (error) {
    if (error instanceof PostValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 })
    }
    console.error('Lawyer post submit error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در ارسال مقاله برای بررسی' }, { status: 403 })
  }
}
