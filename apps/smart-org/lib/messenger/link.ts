// پیوند اختیاری «اتصال به ربات» — کارت ۸الف fixes-0821 (فقط بله)، کارت ۱۲
// fixes-0821 (عمومی برای بله و روبیکا). ورود به این پیوند بسته نیست: نبودش
// فقط یعنی زنجیره‌ی تحویل کد از آن مرحله‌ی ربات رد می‌شود.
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
import { db, type LoginCodeChannel, type MessengerPlatform } from '@/lib/db'
import { botPlatformsForChannel } from './delivery'

const LINK_TOKEN_TTL_MINUTES = 10
// سقف کارت: «۵ بار در ساعت» — به تفکیک هر پلتفرم (نه کلی)، هم‌سقف با سقف
// ارسال کد (otp.ts): هر دو همان ریسک را محدود می‌کنند، کاربر/مهاجمی که مدام
// لینک/کد تازه بخواهد. برخورد با سقف یک پلتفرم باعث رد آن پلتفرم می‌شود، نه
// بقیه‌ی پلتفرم‌ها یا خودِ ورود.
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
function botEnvFor(platform: MessengerPlatform): BotEnv | undefined {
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

/**
 * پیوند «اتصال به ربات» این پلتفرم را فقط وقتی می‌سازد که: ربات env دارد و
 * کاربر هنوز پیوندی ندارد. سقف ۵ بار در ساعت — برخورد با سقف یعنی بی لینک
 * برگردد (undefined)، نه خطا؛ این پیوند هیچ‌وقت ورود را نمی‌بندد.
 */
async function maybeIssueLoginLink(userId: string, platform: MessengerPlatform): Promise<LoginLink | undefined> {
  const env = botEnvFor(platform)
  if (!env) return undefined

  const existing = await db.messengerLink.findUnique({
    where: { userId_platform: { userId, platform } },
  })
  if (existing) return undefined

  if ((await linkTokensThisHour(userId, platform)) >= MAX_LINK_TOKENS_PER_HOUR) return undefined

  const payload = newLoginLinkPayload()
  const expiresAt = new Date(Date.now() + LINK_TOKEN_TTL_MINUTES * 60 * 1000)
  await db.messengerLinkToken.create({ data: { userId, platform, payload, expiresAt } })

  const bot = createMessengerBot(platform, env)
  return { platform, deepLink: bot.deepLink(payload), payload }
}

/**
 * پیوندهای «اتصال به ربات» این کاربر — یک ردیف برای هر پلتفرمی که ربات‌اش
 * واقعاً در زنجیره‌ی این کانال استفاده می‌شود (`botPlatformsForChannel`)، env
 * دارد، و کاربر هنوز پیوند ندارد (کارت ۱۲ fixes-0821). کانال SMS هیچ رباتی
 * در زنجیره ندارد ⇒ آرایه‌ی خالی.
 */
export async function issueLoginLinks(userId: string, channel: LoginCodeChannel): Promise<LoginLink[]> {
  const platforms = botPlatformsForChannel(channel)
  const links: LoginLink[] = []
  for (const platform of platforms) {
    const link = await maybeIssueLoginLink(userId, platform)
    if (link) links.push(link)
  }
  return links
}
