// پیوند «اتصال به ربات» — کارت ۸الف fixes-0821 (فقط بله)، کارت ۱۲ fixes-0821
// (عمومی برای بله و روبیکا)، کارت ۱۴ fixes-0821 (SMO-M56): از این کارت به بعد
// فقط از پروفایل (کارت ۱۵، `POST /api/account/messengers`) ساخته می‌شود — نه
// در مرحله‌ی ورود. ورود به این پیوند بسته نیست: نبودش فقط یعنی زنجیره‌ی
// تحویل کد از آن مرحله‌ی ربات رد می‌شود.
//
// 🔴 چرا نه در ورود: پیش از این کارت پیوند در مرحله‌ی کد ساخته می‌شد — بی
// session کامل، پس هر کس رمز را می‌دانست می‌توانست پیوند حساب پیام‌رسانِ شخص
// دیگری را هم بپذیرد (سعید با شماره‌ی دیگری آزمود، پیوند پذیرفته شد). حالا
// فقط `currentUser()` (NextAuth session) می‌تواند پیوند درخواست کند.
//
// 🔴 ربات بله مشترک (SHARED=1، پیش‌فرض): بک‌اند شبک همین ربات را با offset ی
// مخرب می‌خواند (shaback/backend/app/services/channel/bale_connect_service.py,
// فقط خواندن). پس هر payload ی start باید پیشوند `so` داشته باشد تا
// `syncUpdates('BALE')` بتواند payload های بیگانه (مال شبک) را بی‌صدا و بی
// پاسخ رد کند — این فایل همان پیشوند را می‌سازد، `sync.ts` همان را چک می‌کند.
// ربات روبیکا اختصاصی است (`@AiOrgBot`، بی رقیب روی همان ربات) و این مسئله
// را ندارد، ولی پیشوند یکسان روی هر دو پلتفرم را برای یکدستی نگه می‌داریم —
// ضرری ندارد و فرمت payload را سراسر یکی می‌کند.
import { createMessengerBot, newLinkPayload, isValidPayload } from '@atlas/messenger'
import { db, type MessengerPlatform } from '@/lib/db'

const LINK_TOKEN_TTL_MINUTES = 10
// سقف کارت: «۵ بار در ساعت» — به تفکیک هر پلتفرم (نه کلی)، هم‌سقف با سقف
// ارسال کد (otp.ts): هر دو همان ریسک را محدود می‌کنند، کاربر/مهاجمی که مدام
// لینک/کد تازه بخواهد.
const MAX_LINK_TOKENS_PER_HOUR = 5
const SO_PAYLOAD_PREFIX = 'so'

/** payload ی تازه برای start — همیشه با پیشوند `so`، همیشه در بازه‌ی isValidPayload. */
export function newLoginLinkPayload(): string {
  return SO_PAYLOAD_PREFIX + newLinkPayload()
}

/** آیا این payload مال زنجیره‌ی سازمان هوشمند است (نه یک ربات دیگر روی همان ربات مشترک)؟ */
export function isSmartOrgPayload(payload: string): boolean {
  return isValidPayload(payload) && payload.startsWith(SO_PAYLOAD_PREFIX)
}

export interface LoginLink {
  platform: MessengerPlatform
  deepLink: string
  payload: string
}

interface BotEnv {
  token: string
  username: string
  baseUrl?: string
}

/** env ی ربات این پلتفرم — نبودن token یا username یعنی ربات تنظیم نشده (undefined، نه خطا). */
export function botEnvFor(platform: MessengerPlatform): BotEnv | undefined {
  const prefix = platform === 'BALE' ? 'SMART_ORG_BALE_BOT' : 'SMART_ORG_RUBIKA_BOT'
  const token = process.env[`${prefix}_TOKEN`]
  const username = process.env[`${prefix}_USERNAME`]
  if (!token || !username) return undefined
  return { token, username, baseUrl: process.env[`${prefix}_BASE_URL`] }
}

async function linkTokensThisHour(userId: string, platform: MessengerPlatform): Promise<number> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
  return db.messengerLinkToken.count({
    where: { userId, platform, createdAt: { gte: oneHourAgo } },
  })
}

export type IssueAccountLinkResult =
  | { ok: true; link: LoginLink }
  | { ok: false; status: 400 | 429; error: string }

/**
 * پیوند «اتصال به ربات» این پلتفرم — کارت ۱۴ fixes-0821، فقط از پروفایل،
 * با session کامل (مسیر صدازننده در app/api/account/messengers مسئول
 * احراز session است، این تابع فقط userId می‌گیرد). رد صریح با پیام فارسی —
 * برخلاف پیوند دوره‌ی ورود (که بی‌صدا undefined برمی‌گرداند)، این‌جا کاربر
 * مستقیم دکمه زده، پس باید بداند چرا نشد.
 */
export async function issueAccountLink(userId: string, platform: MessengerPlatform): Promise<IssueAccountLinkResult> {
  const env = botEnvFor(platform)
  if (!env) {
    return { ok: false, status: 400, error: 'ربات این پلتفرم تنظیم نشده است' }
  }

  const existing = await db.messengerLink.findUnique({
    where: { userId_platform: { userId, platform } },
  })
  if (existing) {
    return { ok: false, status: 400, error: 'این پلتفرم قبلاً وصل است — ابتدا آن را قطع کنید' }
  }

  if ((await linkTokensThisHour(userId, platform)) >= MAX_LINK_TOKENS_PER_HOUR) {
    return { ok: false, status: 429, error: 'تعداد درخواست‌های پیوند بیش از حد مجاز است — کمی بعد دوباره تلاش کنید' }
  }

  const payload = newLoginLinkPayload()
  const expiresAt = new Date(Date.now() + LINK_TOKEN_TTL_MINUTES * 60 * 1000)
  await db.messengerLinkToken.create({ data: { userId, platform, payload, expiresAt } })

  const bot = createMessengerBot(platform, env)
  return { ok: true, link: { platform, deepLink: bot.deepLink(payload), payload } }
}
