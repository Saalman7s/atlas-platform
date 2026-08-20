import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/current-user'
import { getOrCreateDraftProfile, submitProfileForReview, ProfileValidationError } from '@/lib/resume/profile-service'

export async function POST() {
  try {
    const user = await requireAuth()
    const profile = await getOrCreateDraftProfile(user.id, user.name)
    const updated = await submitProfileForReview(profile.id)
    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    if (error instanceof ProfileValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 })
    }
    console.error('Resume submit error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ارسال رزومه برای بررسی' }, { status: 500 })
  }
}
