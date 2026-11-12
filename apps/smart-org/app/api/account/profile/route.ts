// `PATCH /api/account/profile` — کاربر نام و ایمیل **خودش** را ویرایش می‌کند.
//
// Source (الگو): apps/smart-org/app/api/users/[id]/route.ts — همان شکل
// `currentUser()` + `err()` + `NextResponse.json({ success, data })`.
// جانشین `PUT /api/v1/account/profile` ی شبک (fastapi + axios).
//
// تفاوت‌های عمدی با route ی اعضا (`/api/users/[id]`):
//  • هیچ `id` ی ورودی ندارد: هدف همیشه `session.user.id` است. کاربر از این
//    مسیر به حساب کسی جز خودش دست نمی‌زند، حتی با بدنه‌ی دستکاری‌شده.
//  • نقش لازم نیست — هر کاربر احراز‌شده‌ای حق ویرایش نام و ایمیل خودش را دارد.
//  • موبایل از این مسیر عوض نمی‌شود: شناسه‌ی ورود (OTP/کد ورود) است و تغییرش
//    باید جریان تأیید خودش را داشته باشد. ارسالش خطای ۴۲۲ می‌گیرد تا
//    بی‌صدا نادیده گرفته نشود.
//  • نقش، کد پرسنلی و عنوان شغلی هم از این مسیر عوض نمی‌شوند (کار مالک/ادمین
//    در `/api/users/[id]` است).
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/** همان قالب خطای `app/api/users/[id]/route.ts` */
function err(message: string, status: number) {
  return NextResponse.json({ success: false, error: message }, { status })
}

const MAX_NAME = 120
const MAX_EMAIL = 190

// اعتبارسنجی ساده و محافظه‌کارانه: یک `@`، بی فاصله، دات‌دار در دامنه.
// (همان سطحی که `type="email"` ی مرورگر می‌پذیرد — کتابخانه‌ی تازه اضافه نشد.)
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/

export async function PATCH(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return err('داده نامعتبر', 422)
  }
  const b = body as Record<string, unknown>

  if ('mobile' in b) {
    return err('تغییر موبایل از این بخش ممکن نیست — موبایل شناسه‌ی ورود شما است', 422)
  }
  for (const forbidden of ['role', 'staffCode', 'jobTitle', 'isActive', 'passwordHash', 'id']) {
    if (forbidden in b) return err('این فیلد از بخش حساب کاربری قابل تغییر نیست', 422)
  }

  const data: { fullName?: string; email?: string | null } = {}

  if ('fullName' in b) {
    const fullName = typeof b.fullName === 'string' ? b.fullName.trim() : ''
    if (fullName.length < 3) return err('نام باید حداقل ۳ نویسه باشد', 422)
    if (fullName.length > MAX_NAME) return err(`نام نباید بیش از ${MAX_NAME} نویسه باشد`, 422)
    data.fullName = fullName
  }

  if ('email' in b) {
    // رشته‌ی خالی ⇒ پاک کردن ایمیل (`null`)، نه ذخیره‌ی `''` — ستون `unique`
    // است و دو رشته‌ی خالی با هم تضاد می‌کنند، ولی چند `null` آزادند.
    const raw = typeof b.email === 'string' ? b.email.trim() : b.email === null ? null : undefined
    if (raw === undefined) return err('ایمیل نامعتبر است', 422)
    if (raw === null || raw === '') {
      data.email = null
    } else {
      const email = raw.toLowerCase()
      if (email.length > MAX_EMAIL) return err('ایمیل بیش از حد بلند است', 422)
      if (!EMAIL_RE.test(email)) return err('ایمیل نامعتبر است', 422)
      // یکتایی: پیام روشن به‌جای خطای P2002 ی خام prisma.
      const taken = await db.user.findFirst({
        where: { email, NOT: { id: viewer.id } },
        select: { id: true },
      })
      if (taken) return err('این ایمیل قبلاً برای حساب دیگری ثبت شده است', 409)
      data.email = email
    }
  }

  if (Object.keys(data).length === 0) return err('هیچ تغییری ارسال نشد', 422)

  try {
    const updated = await db.user.update({
      where: { id: viewer.id },
      data,
      select: { id: true, fullName: true, mobile: true, email: true },
    })
    return NextResponse.json({ success: true, data: updated })
  } catch (e) {
    // رقابت دو درخواست هم‌زمان روی همان ایمیل: بررسی بالا را رد می‌کند ولی
    // ایندکس یکتا نه. P2002 را به همان ۴۰۹ ترجمه می‌کنیم.
    const code = (e as { code?: string })?.code
    if (code === 'P2002') return err('این ایمیل قبلاً برای حساب دیگری ثبت شده است', 409)
    console.error('[api/account/profile] خطای به‌روزرسانی:', e instanceof Error ? e.message : e)
    return err('ذخیره نشد؛ دوباره تلاش کنید', 500)
  }
}
