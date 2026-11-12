// پیوند اختیاری «اتصال به ربات بله» — کارت ۸الف fixes-0821. ورود به این
// پیوند بسته نیست: نبودش فقط یعنی زنجیره‌ی تحویل کد از BALE_BOT رد می‌شود.
//
// 🔴 ربات مشترک (SHARED=1، پیش‌فرض): بک‌اند شبک همین ربات را با offset ی
// مخرب می‌خواند (shaback/backend/app/services/channel/bale_connect_service.py,
// فقط خواندن). پس هر payload ی start باید پیشوند `so` داشته باشد تا
// `syncBaleUpdates` بتواند payload های بیگانه (مال شبک) را بی‌صدا و بی پاسخ
// رد کند — این فایل همان پیشوند را می‌سازد، `sync.ts` همان را چک می‌کند.
import { createMessengerBot, newLinkPayload, isValidPayload } from '@atlas/messenger'
import { db, type LoginCodeChannel } from '@/lib/db'

const LINK_TOKEN_TTL_MINUTES = 10
// سقف کارت: «۵ بار در ساعت». توکن پیوند هم‌سقف با سقف ارسال کد (otp.ts) است —
// هر دو همان ریسک را محدود می‌کنند: کاربر/مهاجمی که مدام لینک/کد تازه بخواهد.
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
  deepLink: string
  payload: string
}

async function linkTokensThisHour(userId: string): Promise<number> {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
  return db.messengerLinkToken.count({
    where: { userId, platform: 'BALE', createdAt: { gte: oneHourAgo } },
  })
}

/**
 * پیوند «اتصال به ربات بله» را فقط وقتی می‌سازد که: کانال workspace BALE
 * است، ربات env دارد، و کاربر هنوز پیوندی ندارد. سقف ۵ بار در ساعت —
 * برخورد با سقف یعنی بی لینک برگردد (undefined)، نه خطا؛ این پیوند هیچ‌وقت
 * ورود را نمی‌بندد.
 */
export async function maybeIssueBaleLoginLink(
  userId: string,
  channel: LoginCodeChannel,
): Promise<LoginLink | undefined> {
  if (channel !== 'BALE') return undefined

  const token = process.env.SMART_ORG_BALE_BOT_TOKEN
  const username = process.env.SMART_ORG_BALE_BOT_USERNAME
  if (!token || !username) return undefined

  const existing = await db.messengerLink.findUnique({
    where: { userId_platform: { userId, platform: 'BALE' } },
  })
  if (existing) return undefined

  if ((await linkTokensThisHour(userId)) >= MAX_LINK_TOKENS_PER_HOUR) return undefined

  const payload = newLoginLinkPayload()
  const expiresAt = new Date(Date.now() + LINK_TOKEN_TTL_MINUTES * 60 * 1000)
  await db.messengerLinkToken.create({ data: { userId, platform: 'BALE', payload, expiresAt } })

  const bot = createMessengerBot('BALE', { token, username, baseUrl: process.env.SMART_ORG_BALE_BOT_BASE_URL })
  return { deepLink: bot.deepLink(payload), payload }
}
