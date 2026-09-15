/**
 * محدودیت تلاش ضدسوءاستفاده (نه سقف هزینه — سند IDENTITY_VERIFICATION.md §۷.۲): فقط مسیرهای
 * بدون ورود و تغییر موبایل. شمارش زیر `pg_advisory_xact_lock` روی هش کد ملی تا رد شدن هم‌زمان
 * چند تلاش از سقف عبور نکند؛ فراخوانی provider و ثبت نتیجهٔ واقعی **خارج** از این قفل انجام
 * می‌شود (شبکه تا ۲۰ ثانیه طول می‌کشد — نگه‌داشتن تراکنش باز برایش صرف نمی‌کند).
 *
 * فقط **فراخوانی‌های واقعی provider** شمرده می‌شوند: ردیف‌های `SKIPPED_RATE_LIMIT` (وگرنه هر تلاش
 * ردشده قفل را تمدید می‌کند) و ردیف‌های استفادهٔ دوباره (`reusedFromId`، هزینه ندارند) نه. یک تلاش
 * کامل تا دو فراخوانی دارد، پس سقف ۱۰ ≈ ۵ تلاش. محدودیت IP عمداً نیست (تصمیم کاربر ۱۴۰۵/۰۶/۲۴):
 * کارکنان از شبکهٔ اداری با یک IP بیرون می‌روند و `X-Forwarded-For` هم قابل جعل است.
 */
import { db } from '@/lib/db'
import { normalizeNationalCode } from '@atlas/kyc/utils'

const WINDOW_HOURS = 24
const MAX_PROVIDER_CALLS_PER_NATIONAL_CODE = 10
const MAX_PROVIDER_CALLS_PER_MOBILE = 10

export interface RateLimitCheckInput {
  nationalCode: string
  mobile: string | null
}

/** `true` = مجاز به ادامه. اگر `false`، caller یک ردیف `SKIPPED_RATE_LIMIT` ثبت می‌کند. */
export async function isWithinRateLimit(input: RateLimitCheckInput): Promise<boolean> {
  const nationalCode = normalizeNationalCode(input.nationalCode)
  const since = new Date(Date.now() - WINDOW_HOURS * 60 * 60 * 1000)
  const billable = { createdAt: { gte: since }, reusedFromId: null, outcome: { not: 'SKIPPED_RATE_LIMIT' as const } }

  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`identity-rate-limit:${nationalCode}`}))`

    const [byNationalCode, byMobile] = await Promise.all([
      tx.identityCheck.count({ where: { nationalCode, ...billable } }),
      input.mobile ? tx.identityCheck.count({ where: { mobile: input.mobile, ...billable } }) : Promise.resolve(0),
    ])

    return byNationalCode < MAX_PROVIDER_CALLS_PER_NATIONAL_CODE && byMobile < MAX_PROVIDER_CALLS_PER_MOBILE
  })
}
