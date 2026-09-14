/**
 * محدودیت تلاش ضدسوءاستفاده (نه سقف هزینه — سند IDENTITY_VERIFICATION.md §۷.۲): فقط مسیرهای
 * بدون ورود و تغییر موبایل. شمارش زیر `pg_advisory_xact_lock` روی هش کد ملی تا رد شدن هم‌زمان
 * چند تلاش از سقف عبور نکند؛ فراخوانی provider و ثبت نتیجهٔ واقعی **خارج** از این قفل انجام
 * می‌شود (شبکه تا ۲۰ ثانیه طول می‌کشد — نگه‌داشتن تراکنش باز برایش صرف نمی‌کند؛ چون قفل روی
 * هش کد ملی است، این فقط تلاش‌های همان کد ملی را کمی دیرتر اجازه می‌دهد، نه بقیهٔ کاربران را).
 */
import { db } from '@/lib/db'
import { normalizeNationalCode } from '@atlas/kyc/utils'

const WINDOW_HOURS = 24
const MAX_PER_NATIONAL_CODE = 5
const MAX_PER_MOBILE = 5
const MAX_PER_IP = 20

export interface RateLimitCheckInput {
  nationalCode: string
  mobile: string | null
  ipAddress: string | null
}

/** `true` = مجاز به ادامه. اگر `false`، مسدود شده — چیزی شمرده/درج نشده جز خودِ IdentityCheck که caller با outcome=SKIPPED_RATE_LIMIT ثبت می‌کند. */
export async function isWithinRateLimit(input: RateLimitCheckInput): Promise<boolean> {
  const nationalCode = normalizeNationalCode(input.nationalCode)
  const since = new Date(Date.now() - WINDOW_HOURS * 60 * 60 * 1000)

  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`identity-rate-limit:${nationalCode}`}))`

    const [byNationalCode, byMobile, byIp] = await Promise.all([
      tx.identityCheck.count({ where: { nationalCode, createdAt: { gte: since } } }),
      input.mobile ? tx.identityCheck.count({ where: { mobile: input.mobile, createdAt: { gte: since } } }) : Promise.resolve(0),
      input.ipAddress ? tx.identityCheck.count({ where: { ipAddress: input.ipAddress, createdAt: { gte: since } } }) : Promise.resolve(0),
    ])

    return byNationalCode < MAX_PER_NATIONAL_CODE && byMobile < MAX_PER_MOBILE && byIp < MAX_PER_IP
  })
}
