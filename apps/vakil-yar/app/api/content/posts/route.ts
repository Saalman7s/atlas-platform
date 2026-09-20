// فهرست/ایجاد مقالات وکیل جاری — گیت موقت روی document.archive.manage (طرح طلایی)،
// رجوع به گزارش پایان کار: content.publish هنوز به lib/auth/plans.ts اضافه نشده.
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant, can } from '@/lib/current-user'
import { getOrCreateDraftProfile } from '@/lib/resume/profile-service'
import { listPostsForProfile, createDraftPost } from '@/lib/content/post-service'
import { lawyerPostSchema } from '@/lib/validations/post'

export async function GET() {
  try {
    const { user } = await requireTenant()
    if (!(await can(user, 'document.archive.manage'))) throw new Error('FORBIDDEN')
    const profile = await getOrCreateDraftProfile(user.id, user.name)
    const posts = await listPostsForProfile(profile.id)
    return NextResponse.json({ success: true, data: posts })
  } catch (error) {
    console.error('Lawyer posts GET error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در دریافت مقالات' }, { status: 403 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user, tenantId } = await requireTenant()
    if (!(await can(user, 'document.archive.manage'))) throw new Error('FORBIDDEN')
    const body = await req.json()
    const parsed = lawyerPostSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
    }
    const profile = await getOrCreateDraftProfile(user.id, user.name)
    const post = await createDraftPost(tenantId, profile.id, parsed.data)
    return NextResponse.json({ success: true, data: post })
  } catch (error) {
    console.error('Lawyer posts POST error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در ایجاد مقاله' }, { status: 403 })
  }
}
