// GET/PUT سربرگ و مهر عضویت جاری (S1-J). tenantId/membershipId همیشه از سشن
// (requireTenant) — هرگز از ورودی کاربر.
import { NextRequest, NextResponse } from 'next/server'
import { requireTenant, can } from '@/lib/current-user'
import { getLetterheadContext, upsertCustomLetterhead, LetterheadFileRequiredError } from '@/lib/letterhead/letterhead-service'
import { updateLetterheadSchema } from '@/lib/letterhead/validations'

export async function GET() {
  try {
    const { user, tenantId } = await requireTenant()
    const [context, canUploadCustom] = await Promise.all([
      getLetterheadContext(user, tenantId),
      can(user, 'letterhead.custom.upload'),
    ])
    return NextResponse.json({ success: true, data: { ...context, canUploadCustom } })
  } catch (error) {
    console.error('Letterhead GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت سربرگ' }, { status: 500 })
  }
}

/**
 * PUT /api/letterhead — ذخیره‌ی fileUrl (سربرگ اختصاصی) و/یا stampUrl (مهر) بعد از
 * آپلود موفق در MinIO. هر دو با همان قابلیت گیت شده‌اند — رجوع به توضیح تصمیم در
 * گزارش نشست: مهر بدون سربرگ اختصاصی معنا ندارد، چون stampUrl فیلدی روی همان مدل
 * Letterhead است که فقط دارنده‌ی letterhead.custom.upload می‌تواند بسازد.
 */
export async function PUT(req: NextRequest) {
  const { user, tenantId } = await requireTenant()

  if (!user.membershipId || !(await can(user, 'letterhead.custom.upload'))) {
    return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
  }

  const body = await req.json()
  const parsed = updateLetterheadSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' },
      { status: 400 },
    )
  }

  try {
    const letterhead = await upsertCustomLetterhead(tenantId, user.membershipId, parsed.data)
    return NextResponse.json({ success: true, data: letterhead })
  } catch (error) {
    if (error instanceof LetterheadFileRequiredError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 })
    }
    console.error('Letterhead PUT error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ذخیره‌ی سربرگ' }, { status: 500 })
  }
}
