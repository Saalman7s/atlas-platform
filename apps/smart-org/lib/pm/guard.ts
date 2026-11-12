// lib/pm/guard.ts — تنها دروازه‌ی ورود به ERPNext از این اپ.
//
// هر route و هر صفحه‌ی `projects/**` با `requirePmContext()` شروع می‌شود؛ هیچ‌جا
// `getUserErpClient` را مستقیم صدا نمی‌زند، چون آن‌وقت گیت نقش و گیت workspace
// در دو جا تکرار می‌شد و دیر یا زود واگرا می‌شد.
//
// Server-only: کلاینت ERP کلید رمزگشایی‌شده را نگه می‌دارد.
import 'server-only'
import { NextResponse } from 'next/server'
import type { ErpClient } from '@atlas/erpnext'
import { ErpAuthError, ErpError, ErpNotFoundError, ErpValidationError, isErpUnavailable } from '@atlas/erpnext'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { ErpSiteNotLinkedError, ErpUserNotProvisionedError, getUserErpClient } from './erp-site'

/** نقش‌هایی که می‌توانند پروژه/تسک بسازند و ویرایش کنند. بقیه فقط می‌خوانند. */
const MANAGE_ROLES = ['OWNER', 'ADMIN', 'MANAGER'] as const

/** نقشی که هیچ دسترسی PM ندارد — برایش کاربر ERPNext هم ساخته نمی‌شود (کارت ۵). */
const PM_DENIED_ROLES = ['VIEWER'] as const

export class PmAuthRequiredError extends Error {
  constructor() {
    super('برای دیدن این بخش باید وارد شوید.')
    this.name = 'PmAuthRequiredError'
  }
}

export class PmNoWorkspaceError extends Error {
  constructor() {
    super('حساب شما عضو هیچ محیط کاری نیست، پس پروژه‌ای برای نمایش وجود ندارد.')
    this.name = 'PmNoWorkspaceError'
  }
}

export class PmForbiddenError extends Error {
  constructor(message = 'نقش شما به بخش مدیریت پروژه دسترسی ندارد.') {
    super(message)
    this.name = 'PmForbiddenError'
  }
}

export interface PmContext {
  workspaceId: string
  membershipId: string
  userId: string
  role: string
  /** نام User ی ERPNext (ایمیل) — `owner`/`_assign` با همین مقدار مقایسه می‌شود. */
  erpUser: string
  client: ErpClient
  /** `OWNER|ADMIN|MANAGER` — گیت نوشتن. */
  canManage: boolean
}

/**
 * سشن ⇒ کلاینت ERPNext ی خودِ همان نفر.
 *
 * خطاها همه تایپ‌شده‌اند تا صفحه و route یکسان رفتار کنند:
 * - `PmAuthRequiredError` — سشن نیست
 * - `PmNoWorkspaceError` — سشن هست ولی عضویت/محیط کاری ندارد (حساب مدیریت پلتفرم)
 * - `PmForbiddenError` — نقش `VIEWER`
 * - `ErpUserNotProvisionedError` — عضویت `ErpUserLink` ی فعال ندارد (کارت ۵)
 * - `ErpSiteNotLinkedError` — محیط کاری `ErpSiteLink` ندارد (کارت ۵)
 */
export async function requirePmContext(): Promise<PmContext> {
  const user = await currentUser()
  if (!user?.id) throw new PmAuthRequiredError()
  if (!user.workspaceId || !user.membershipId) throw new PmNoWorkspaceError()

  const role = user.role ? String(user.role) : ''
  if (role.length === 0 || (PM_DENIED_ROLES as readonly string[]).includes(role)) {
    throw new PmForbiddenError(
      'نقش «بیننده» به بخش مدیریت پروژه دسترسی ندارد. برای دسترسی با مالک محیط کاری تماس بگیرید.',
    )
  }

  // `erpUser` از همین ردیف می‌آید؛ `getUserErpClient` فقط کلاینت برمی‌گرداند.
  // هر دو همان شرط «ردیف هست و باطل نشده» را می‌سنجند تا اگر کارت ۵ شرطش را عوض
  // کرد این‌جا سکوت نکند. `membership.pmManager` هم همین‌جا می‌آید (کارت ۱۲) —
  // یک کوئری، نه یک رفت‌وبرگشت جدا به دیتابیس.
  const link = await db.erpUserLink.findUnique({
    where: { membershipId: user.membershipId },
    select: { erpUser: true, revokedAt: true, membership: { select: { pmManager: true } } },
  })
  if (!link || link.revokedAt !== null) throw new ErpUserNotProvisionedError(user.membershipId)

  const client = await getUserErpClient(user.membershipId)

  return {
    workspaceId: user.workspaceId,
    membershipId: user.membershipId,
    userId: user.id,
    role,
    erpUser: link.erpUser,
    client,
    canManage: (MANAGE_ROLES as readonly string[]).includes(role) || link.membership.pmManager,
  }
}

/**
 * خطا ⇒ پاسخ JSON ی همان قرارداد اپ (`{ success: false, error }`، مثل
 * `app/api/users/route.ts`). هیچ route ی PM خودش status نمی‌سازد.
 *
 * ۵۰۳ تنها برای «خود ERP پایین است» (ریسک ۶ه ی PLAN: پس از بوت ۵۰۲ می‌دهد) —
 * تا UI بتواند «تلاش دوباره» نشان دهد، نه پیام خطای همیشگی.
 */
export function pmErrorResponse(e: unknown): NextResponse {
  if (isErpUnavailable(e)) {
    return json('ERP در دسترس نیست. چند لحظه بعد دوباره تلاش کنید.', 503)
  }
  if (e instanceof PmAuthRequiredError) return json(e.message, 401)
  if (e instanceof PmForbiddenError) return json(e.message, 403)
  if (e instanceof PmNoWorkspaceError) return json(e.message, 403)
  if (e instanceof ErpUserNotProvisionedError) return json(e.message, 409)
  if (e instanceof ErpSiteNotLinkedError) return json(e.message, 409)
  if (e instanceof ErpAuthError) {
    // کلید per-user باطل شده (مثلاً کاربر در ERPNext غیرفعال شد) — همان خانواده‌ی
    // «دسترسی باید دوباره ساخته شود»، پس ۴۰۹ نه ۵۰۰.
    return json('دسترسی شما به ERP معتبر نیست؛ باید دوباره ساخته شود.', 409)
  }
  if (e instanceof ErpNotFoundError) return json('این رکورد در ERP پیدا نشد.', 404)
  if (e instanceof ErpValidationError) return json(e.message, 422)
  if (e instanceof ErpError) return json(e.message, 502)

  console.error('[pm] خطای ناشناخته', e)
  return json('خطای غیرمنتظره در ارتباط با ERP', 500)
}

function json(error: string, status: number): NextResponse {
  return NextResponse.json({ success: false, error }, { status })
}

/** همان نگاشت `pmErrorResponse` ولی برای صفحه‌ها (server component) — فقط پیام. */
export function pmErrorMessage(e: unknown): string {
  if (isErpUnavailable(e)) return 'ERP در دسترس نیست. چند لحظه بعد دوباره تلاش کنید.'
  if (e instanceof PmAuthRequiredError) return e.message
  if (e instanceof PmForbiddenError) return e.message
  if (e instanceof PmNoWorkspaceError) return e.message
  if (e instanceof ErpUserNotProvisionedError) {
    return 'دسترسی شما به مدیریت پروژه هنوز ساخته نشده است. با مالک محیط کاری تماس بگیرید.'
  }
  if (e instanceof ErpSiteNotLinkedError) {
    return 'ERP این محیط کاری وصل نشده است. با مدیر سیستم تماس بگیرید.'
  }
  if (e instanceof ErpAuthError) return 'دسترسی شما به ERP معتبر نیست؛ باید دوباره ساخته شود.'
  if (e instanceof ErpError) return e.message
  return 'خطای غیرمنتظره در ارتباط با ERP'
}
