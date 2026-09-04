// Source: apps/etebar/lib/api-helpers.ts
//
// نقطهٔ واحد کمک‌کننده‌های route handler. تا ۱۴۰۵/۰۶/۰۹ پنج کپی تقریباً یکسان از همین
// فایل زیر `app/api/*/_helpers.ts` پخش بود (products, categories, brands, exhibitions,
// sponsors) — هر کدام با یک اینترفیس هم‌شکل ولی هم‌نام‌ متفاوت. نتیجه‌اش این بود که
// `requireSuperAdmin` فقط در یکی وجود داشت و بقیه مجبور بودند از مسیر نسبی عجیب
// `../../products/_helpers` وارد کنند. همه در یک فایل ادغام شدند.
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

export interface ApiUser {
  id: string
  name: string
  email: string
  role: string
  organizationId?: string | null
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status })
}

export async function requireSession() {
  const session = await getServerSession(authOptions)
  return (session?.user as unknown as ApiUser) ?? null
}

/**
 * محدودهٔ چندمستأجری: SUPER_ADMIN همهٔ سازمان‌ها را می‌بیند (فیلتر null)،
 * بقیهٔ نقش‌ها فقط organizationId خودشان را — این مقدار هرگز از بدنهٔ درخواست خوانده نمی‌شود.
 */
export function getOrgFilter(user: ApiUser): string | null {
  if (user.role === 'SUPER_ADMIN') return null
  return user.organizationId ?? null
}

/**
 * سازمانی که این کاربر در آن *می‌نویسد*. برخلاف getOrgFilter که برای خواندن است و برای
 * SUPER_ADMIN می‌تواند null (یعنی همه) باشد، نوشتن همیشه به یک سازمان مشخص نیاز دارد.
 */
export function requireOrgId(user: ApiUser): string | null {
  return user.organizationId ?? null
}

/**
 * فقط ADMIN و SUPER_ADMIN مجازند. در صورت عدم دسترسی یک NextResponse برمی‌گرداند،
 * وگرنه null — الگوی استفاده: const deny = requireAdmin(user); if (deny) return deny
 */
export function requireAdmin(user: ApiUser): ReturnType<typeof jsonError> | null {
  if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    return jsonError('دسترسی ممنوع — این عملیات نیاز به نقش مدیر دارد', 403)
  }
  return null
}

/**
 * هر کاربر کارمندِ فروشگاه — OPERATOR، ADMIN یا SUPER_ADMIN.
 *
 * ۱۴۰۵/۰۶/۱۱ به تصمیم سعید: افزودن و ویرایش محصول و import فاکتور PDF از انحصار
 * مدیر درآمد و به اپراتور هم داده شد. جدول فاز ۶
 * (docs/bazaar/features/users-and-permissions.md) به‌روز شد.
 *
 * ⚠️ عمداً یک helper نام‌دار است، نه «حذف کردن نگهبان». اگر فردا نقش تازه‌ای اضافه
 * شود (مثلاً VIEWER فقط-خواندنی)، نبودِ چک یعنی آن نقش هم بی‌سر‌و‌صدا اجازه پیدا
 * می‌کرد؛ این‌طوری فهرست مجاز صریح و قابل grep است.
 *
 * این‌ها همچنان فقط مدیر می‌توانند: حذف محصول، ابطال فاکتور، تغییر دسته/برند،
 * گزارش تسویه، و مدیریت کاربر. (۱۴۰۵/۰۶/۱۴: مرجوعی از این فهرست درآمد و به اپراتور
 * هم داده شد — جدول فاز ۶ به‌روز شد؛ ابطال فاکتور جدا مانده، هنوز فقط‌مدیر.)
 */
export function requireStaff(user: ApiUser): ReturnType<typeof jsonError> | null {
  if (user.role !== 'OPERATOR' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    return jsonError('دسترسی ممنوع', 403)
  }
  return null
}

/**
 * فقط SUPER_ADMIN مجاز است.
 */
export function requireSuperAdmin(user: ApiUser): ReturnType<typeof jsonError> | null {
  if (user.role !== 'SUPER_ADMIN') {
    return jsonError('دسترسی ممنوع — این عملیات فقط برای مدیر ارشد است', 403)
  }
  return null
}

const SLUG_ASCII_REGEX = /[^a-z0-9]+/g

/**
 * نام‌های فارسی/عربی در اسلاگ باقی نمی‌مانند (فقط ASCII) — دقیقاً الگوی
 * apps/mizban/lib/services/tenant-service.ts چون مسیرهای Next.js با اسلاگ غیرلاتین مشکل دارند.
 */
export function slugify(name: string): string {
  const ascii = name
    .trim()
    .toLowerCase()
    .replace(SLUG_ASCII_REGEX, '-')
    .replace(/^-+|-+$/g, '')

  return ascii || Math.random().toString(36).slice(2, 8)
}
