/**
 * محدودیت تلاش ضدسوءاستفاده (نه سقف هزینه — سند IDENTITY_VERIFICATION.md §۷.۲): فقط مسیرهای
 * بدون ورود و تغییر موبایل. شمارش زیر `pg_advisory_xact_lock` روی هش کد ملی تا رد شدن هم‌زمان
 * چند تلاش از سقف عبور نکند؛ فراخوانی provider و ثبت نتیجهٔ واقعی **خارج** از این قفل انجام
 * می‌شود (شبکه تا ۲۰ ثانیه طول می‌کشد — نگه‌داشتن تراکنش باز برایش صرف نمی‌کند).
 *
 * فقط **فراخوانی‌های واقعی provider** شمرده می‌شوند: ردیف‌های `SKIPPED_RATE_LIMIT` (وگرنه هر تلاش
 * ردشده قفل را تمدید می‌کند)، ردیف‌های استفادهٔ دوباره (`reusedFromId`، هزینه ندارند)، و ردیف‌های
 * `PROVIDER_ERROR` با کدهای خطای **سمت ما** (`PROVIDER_SIDE_FAULT_CODES`) نه — این‌ها نشانهٔ
 * مشکل شارژ/پیکربندی سرور هستند، نه تلاش کاربر، و نباید سهمیهٔ او را بسوزانند.
 * TIMEOUT/NETWORK/BAD_RESPONSE همچنان شمرده می‌شوند (می‌توانند ناشی از ورودی کاربر باشند).
 * محدودیت IP عمداً نیست (تصمیم کاربر ۱۴۰۵/۰۶/۲۴): کارکنان از شبکهٔ اداری با یک IP بیرون
 * می‌روند و `X-Forwarded-For` هم قابل جعل است.
 */
import { db } from '@/lib/db'
import { normalizeNationalCode } from '@atlas/kyc/utils'

const WINDOW_HOURS = 24
const MAX_PROVIDER_CALLS_PER_NATIONAL_CODE = 10
const MAX_PROVIDER_CALLS_PER_MOBILE = 10

/**
 * کدهای خطای `PROVIDER_ERROR` که منشأشان سمت ماست (شارژ/توکن/IP) — نه تلاش کاربر.
 * این ردیف‌ها از شمارش rate-limit حذف می‌شوند تا خطای زیرساخت، سهمیهٔ کاربر را نسوزاند.
 * نکته: notify-admin.ts فهرست متفاوتی دارد (BAD_RESPONSE هم آنجا هست) — آن فهرست برای
 * اطلاع مدیر است و با این فهرست متفاوت است؛ از یک منبع نمی‌خوانند.
 */
export const PROVIDER_SIDE_FAULT_CODES = ['INSUFFICIENT_CREDIT', 'UNAUTHORIZED', 'FORBIDDEN'] as const

export interface RateLimitCheckInput {
  nationalCode: string
  mobile: string | null
}

/**
 * آیا یک ردیف IdentityCheck در شمارش rate-limit حساب می‌شود؟
 * منطق خالص برای تست — همان شرط WHERE را بازتاب می‌دهد.
 */
export function isRowBillable(outcome: string, errorCode: string | null): boolean {
  if (outcome === 'SKIPPED_RATE_LIMIT') return false
  if (
    outcome === 'PROVIDER_ERROR' &&
    errorCode !== null &&
    (PROVIDER_SIDE_FAULT_CODES as readonly string[]).includes(errorCode)
  )
    return false
  return true
}

/** `true` = مجاز به ادامه. اگر `false`، caller یک ردیف `SKIPPED_RATE_LIMIT` ثبت می‌کند. */
export async function isWithinRateLimit(input: RateLimitCheckInput): Promise<boolean> {
  const nationalCode = normalizeNationalCode(input.nationalCode)
  const since = new Date(Date.now() - WINDOW_HOURS * 60 * 60 * 1000)

  // NOT-array: Prisma ترجمه می‌کند به
  //   NOT (outcome = 'SKIPPED_RATE_LIMIT')
  //   AND NOT (outcome = 'PROVIDER_ERROR' AND error_code IN (...))
  // برای ردیف‌هایی که errorCode آن‌ها null است (outcome های دیگر مثل MATCHED)، شرط دوم
  // FALSE می‌دهد و NOT FALSE = TRUE → آن ردیف‌ها درست شمرده می‌شوند.
  const billable = {
    createdAt: { gte: since },
    reusedFromId: null,
    NOT: [
      { outcome: 'SKIPPED_RATE_LIMIT' as const },
      { outcome: 'PROVIDER_ERROR' as const, errorCode: { in: [...PROVIDER_SIDE_FAULT_CODES] } },
    ],
  }

  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`identity-rate-limit:${nationalCode}`}))`

    const [byNationalCode, byMobile] = await Promise.all([
      tx.identityCheck.count({ where: { nationalCode, ...billable } }),
      input.mobile ? tx.identityCheck.count({ where: { mobile: input.mobile, ...billable } }) : Promise.resolve(0),
    ])

    return byNationalCode < MAX_PROVIDER_CALLS_PER_NATIONAL_CODE && byMobile < MAX_PROVIDER_CALLS_PER_MOBILE
  })
}
