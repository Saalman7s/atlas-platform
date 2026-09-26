// Source: apps/etebar/lib/api-helpers.ts
//
// نقطهٔ واحد کمک‌کننده‌های route handler. تا ۱۴۰۵/۰۶/۰۹ پنج کپی تقریباً یکسان از همین
// فایل زیر `app/api/*/_helpers.ts` پخش بود (products, categories, brands, exhibitions,
// sponsors) — هر کدام با یک اینترفیس هم‌شکل ولی هم‌نام‌ متفاوت. نتیجه‌اش این بود که
// `requireSuperAdmin` فقط در یکی وجود داشت و بقیه مجبور بودند از مسیر نسبی عجیب
// `../../products/_helpers` وارد کنند. همه در یک فایل ادغام شدند.
import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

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
 * نام کوکی «سازمان فعال». فقط برای SUPER_ADMIN معنا دارد — بقیهٔ نقش‌ها همیشه در
 * organizationId خودشان کار می‌کنند. مقدارش صرفاً «کدام سازمان را نشانم بده» است و
 * روی هر درخواست دوباره در برابر دیتابیس معتبرسنجی می‌شود (سازمان باید وجود و isActive
 * داشته باشد)، پس نیازی به امضای رمزنگاری‌شده نیست — یک کاربر SUPER_ADMIN مجاز است هر
 * سازمانی را ببیند، این کوکی فقط تعیین می‌کند کدام‌یک را.
 */
export const ACTIVE_ORG_COOKIE = 'bazaar_active_org_id'

/**
 * سازمانی که این درخواست باید در بستر آن اجرا شود.
 * - نقش‌های غیر SUPER_ADMIN: همیشه organizationId خودشان.
 * - SUPER_ADMIN: سازمان فعالِ انتخاب‌شده (کوکی «فاز ۱۳» — سوییچ سازمان). اگر کوکی خالی
 *   بود، به سازمانی نامعتبر/غیرفعال اشاره می‌کرد، به organizationId خودِ کاربر برمی‌گردیم.
 *
 * ⚠️ پیش از فاز ۱۳ این تابع برای SUPER_ADMIN همیشه `null` برمی‌گرداند (یعنی «فیلتر نگذار») —
 * با یک سازمان بی‌ضرر بود، ولی با آمدن سازمان دوم/سوم یعنی دیدن و نوشتنِ بدون‌مرزِ دادهٔ
 * همهٔ مستأجرها با هم. حالا همیشه یک سازمان مشخص برمی‌گردد؛ دیدن «همهٔ سازمان‌ها» باید
 * صریحاً در یک مسیر گزارش جداگانه ساخته شود، نه پیش‌فرض بی‌صدای این تابع.
 */
async function resolveActiveOrganizationId(user: ApiUser): Promise<string | null> {
  if (user.role !== 'SUPER_ADMIN') {
    return user.organizationId ?? null
  }

  const store = await cookies()
  const cookieOrgId = store.get(ACTIVE_ORG_COOKIE)?.value
  if (cookieOrgId) {
    const org = await db.organization.findUnique({
      where: { id: cookieOrgId },
      select: { id: true, isActive: true },
    })
    if (org?.isActive) return org.id
  }

  return user.organizationId ?? null
}

/**
 * محدودهٔ چندمستأجری برای *خواندن*. برای هر نقشی (از جمله SUPER_ADMIN) یک سازمان مشخص
 * برمی‌گرداند — سازمان فعال. برای دیدن همزمان چند سازمان از یک مسیر گزارش صریح استفاده کن.
 */
export async function getOrgFilter(user: ApiUser): Promise<string | null> {
  return resolveActiveOrganizationId(user)
}

/**
 * سازمانی که این کاربر در آن *می‌نویسد* — همیشه سازمان فعال، هرگز از بدنهٔ درخواست خوانده نمی‌شود.
 */
export async function requireOrgId(user: ApiUser): Promise<string | null> {
  return resolveActiveOrganizationId(user)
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

// ─── فاز ۲۴ کارت ۴ — دفتر فعال (BookSet) ────────────────────────────────────
//
// همان مکانیزم ACTIVE_ORG_COOKIE/resolveActiveOrganizationId بالا، برای بُعد دفتر.
// تفاوت عمدی: سوییچ سازمان فقط SUPER_ADMIN است، ولی سوییچ دفتر برای ADMIN هم هست —
// حسابدار همان کاربری است که بین دفاتر رسمی/غیررسمی جابه‌جا می‌شود (بخش ۲-۱۰ سند،
// تصمیم ت۳ در docs/bazaar/tasks/phase-24/PACK.md). کوکی این‌جا هم امضا نمی‌شود؛
// دلیلش عیناً همان استدلال ACTIVE_ORG_COOKIE است — هر بار در برابر دیتابیس (وجود +
// isActive + هم‌سازمانی با سازمان فعال) دوباره اعتبارسنجی می‌شود.
export const ACTIVE_BOOK_SET_COOKIE = 'bazaar_active_book_set_id'

/**
 * دفتری که این درخواست باید در بستر آن اجرا شود.
 * - کوکی را می‌خواند، در برابر دیتابیس معتبرسنجی می‌کند (وجود + isActive + همان سازمان
 *   فعال) و اگر معتبر نبود به دفتر isDefault همان سازمان برمی‌گردد.
 * - اگر سازمان هنوز هیچ دفتری نساخته (یا هیچ‌کدام isActive نیستند)، `null` برمی‌گرداند —
 *   خواننده (route) مسئول تصمیم است که این یعنی «هنوز دفتری نیست»، نه خطا.
 */
async function resolveActiveBookSetId(user: ApiUser): Promise<string | null> {
  const organizationId = await resolveActiveOrganizationId(user)
  if (!organizationId) return null

  const store = await cookies()
  const cookieBookSetId = store.get(ACTIVE_BOOK_SET_COOKIE)?.value
  if (cookieBookSetId) {
    const bookSet = await db.bookSet.findUnique({
      where: { id: cookieBookSetId },
      select: { id: true, organizationId: true, isActive: true },
    })
    if (bookSet?.isActive && bookSet.organizationId === organizationId) return bookSet.id
  }

  const defaultBookSet = await db.bookSet.findFirst({
    where: { organizationId, isDefault: true, isActive: true },
    select: { id: true },
  })
  return defaultBookSet?.id ?? null
}

/**
 * محدودهٔ دفتر برای *خواندن*. `null` یعنی سازمان هنوز دفتری ندارد — نه خطا.
 */
export async function getBookSetFilter(user: ApiUser): Promise<string | null> {
  return resolveActiveBookSetId(user)
}

/**
 * دفتری که این کاربر در آن *می‌نویسد* — همیشه دفتر فعال، هرگز از بدنهٔ درخواست خوانده نمی‌شود.
 */
export async function requireBookSetId(user: ApiUser): Promise<string | null> {
  return resolveActiveBookSetId(user)
}
