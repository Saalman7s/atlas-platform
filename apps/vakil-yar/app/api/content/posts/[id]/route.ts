// خواندن/ویرایش/حذف یک مقاله — همیشه محدود به پروفایل کاربر جاری (getOwnedPost)
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant, can } from '@/lib/current-user'
import { getOrCreateDraftProfile } from '@/lib/resume/profile-service'
import { getOwnedPost, updateDraftPost, deleteDraftPost, PostValidationError } from '@/lib/content/post-service'
import { lawyerPostSchema } from '@/lib/validations/post'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requireTenant()
    if (!(await can(user, 'document.archive.manage'))) throw new Error('FORBIDDEN')
    const { id } = await params
    const profile = await getOrCreateDraftProfile(user.id, user.name)
    const post = await getOwnedPost(profile.id, id)
    return NextResponse.json({ success: true, data: post })
  } catch (error) {
    if (error instanceof PostValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 404 })
    }
    console.error('Lawyer post GET error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در دریافت مقاله' }, { status: 403 })
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requireTenant()
    if (!(await can(user, 'document.archive.manage'))) throw new Error('FORBIDDEN')
    const { id } = await params
    const body = await req.json()
    const parsed = lawyerPostSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
    }
    const profile = await getOrCreateDraftProfile(user.id, user.name)
    const post = await updateDraftPost(profile.id, id, parsed.data)
    return NextResponse.json({ success: true, data: post })
  } catch (error) {
    if (error instanceof PostValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 409 })
    }
    console.error('Lawyer post PUT error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در ذخیره‌ی مقاله' }, { status: 403 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { user } = await requireTenant()
    if (!(await can(user, 'document.archive.manage'))) throw new Error('FORBIDDEN')
    const { id } = await params
    const profile = await getOrCreateDraftProfile(user.id, user.name)
    await deleteDraftPost(profile.id, id)
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof PostValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 409 })
    }
    console.error('Lawyer post DELETE error:', error)
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز یا خطا در حذف مقاله' }, { status: 403 })
  }
}
