// `syncUpdates(platform)` — کارت ۸الف fixes-0821 (بله)، کارت ۱۲ fixes-0821
// (عمومی برای بله و روبیکا). هر `/start so…` ی معتبر و منقضی‌نشده را به
// `MessengerLink` تبدیل می‌کند و در همان چت پاسخ می‌دهد.
//
// 🔴 ربات بله مشترک (پیش‌فرض SHARED=1): بک‌اند شبک همین ربات را با offset ی
// مخرب می‌خواند (shaback/backend/app/services/channel/bale_connect_service.py —
// تلگرام‌مانند: پاس‌دادن offset یعنی «این و قبل‌ترها را دیگر نده»، یک صفِ
// مشترک برای هر خواننده‌ای). پس برای بله:
//   - `getUpdates()` بی offset صدا زده می‌شود — خودش چیزی را ack نمی‌کند.
//   - `MessengerCursor.offset` فقط محلی است (چه update_idهایی را خودمان
//     قبلاً دیدیم)، نه چیزی که به بله اعلام شود.
//   - ack واقعی (offset دادن به getUpdates) فقط وقتی دسته ≥ ۹۰ است و فقط تا
//     آخرین update ی که `message.date` اش بیش از ۱۵ دقیقه گذشته — یعنی
//     صرفاً برای سبک‌کردن صفی که دارد پر می‌شود، و فقط چیزهایی که دیگر بعید
//     است شبک هنوز منتظرشان باشد.
//   - payload ی بی‌پیشوند `so` (مال شبک) بی‌صدا و بی پاسخ رد می‌شود.
// `SHARED=0` یعنی ربات بله هم مخصوص همین اپ است ⇒ ack عادی (offset همیشه فرستاده می‌شود).
//
// ربات روبیکا (`@AiOrgBot`، کارت ۱۱) اختصاصی است — بی مسئله‌ی صف مشترک —
// پس cursor اش «عادی»ست: همیشه با آخرین `next_offset_id` (رشته‌ای، نه عددی؛
// `MessengerCursor.cursorText`) جلو می‌رود، بی batch-threshold و بی ack
// شرطی. دو تابع داخلی جدا (`syncBale`/`syncRubika`) چون شکل cursor‌شان
// (BigInt در برابر string) و قاعده‌ی ack‌شان (شرطی در برابر همیشگی) ریشه‌ای
// فرق دارد؛ `syncUpdates` فقط dispatcher عمومی روی پلتفرم است.
import { createMessengerBot } from '@atlas/messenger'
import { db, type MessengerPlatform } from '@/lib/db'
import { isSmartOrgPayload } from './link'

const SHARED_BOT_ACK_BATCH_THRESHOLD = 90
const SHARED_BOT_ACK_STALE_MS = 15 * 60 * 1000
// پاسخ پیوند موفق — کارت ۱۴ fixes-0821 (SMO-M56) متن را عوض کرد: واژه‌ی
// «ربات» نه، «دستیار سازمان»، و نام پلتفرم توی خود پیام (بله/روبیکا).
const PLATFORM_LABEL_FA: Record<MessengerPlatform, string> = { BALE: 'بله', RUBIKA: 'روبیکا' }
function linkedReply(platform: MessengerPlatform): string {
  return `حساب شما به دستیار سازمان در ${PLATFORM_LABEL_FA[platform]} وصل شد ✅`
}

interface BaleUpdateShape {
  update_id?: number
  message?: { date?: number }
}

/** خوانشی که env ندارد یعنی ربات تنظیم نشده — بی crash، فقط هیچ کاری نکن. */
async function syncBale(): Promise<void> {
  const token = process.env.SMART_ORG_BALE_BOT_TOKEN
  const username = process.env.SMART_ORG_BALE_BOT_USERNAME
  if (!token || !username) return

  const shared = process.env.SMART_ORG_BALE_BOT_SHARED !== '0'
  const bot = createMessengerBot('BALE', { token, username, baseUrl: process.env.SMART_ORG_BALE_BOT_BASE_URL })

  await db.$transaction(async (tx) => {
    // یک قفل برای کل سنک — دو درخواست هم‌زمان نباید هر دو همان دسته‌ی
    // update ها را دوبار پردازش کنند یا هر دو تصمیم به ack بگیرند.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('MessengerSync:BALE'))`

    const cursorRow = await tx.messengerCursor.findUnique({ where: { platform: 'BALE' } })
    const localOffset = cursorRow?.offset ?? BigInt(0)

    let updates: BaleUpdateShape[]
    try {
      updates = (shared ? await bot.getUpdates() : await bot.getUpdates(Number(localOffset))) as BaleUpdateShape[]
    } catch (error) {
      console.error('[messenger-sync] bale getUpdates failed', { reason: error instanceof Error ? error.message : error })
      return
    }

    let maxUpdateId = localOffset
    for (const update of updates) {
      const updateId = BigInt(update.update_id ?? 0)
      if (updateId > maxUpdateId) maxUpdateId = updateId
      if (updateId <= localOffset) continue // قبلاً پردازش شده (سنک قبلی یا سرور دوباره داده)

      const start = bot.parseStart(update)
      if (!start) continue
      if (!isSmartOrgPayload(start.payload)) continue // payload بیگانه (مال شبک روی ربات مشترک) — بی‌صدا رد

      const linkToken = await tx.messengerLinkToken.findUnique({ where: { payload: start.payload } })
      if (!linkToken || linkToken.usedAt || linkToken.expiresAt < new Date()) continue

      // chatId ی تکراری (کاربر دیگری قبلاً همین چت را وصل کرده بود) ⇒ آن
      // پیوند جابه‌جا می‌شود، نه خطا — @@unique([platform, chatId]) وگرنه رد می‌کرد.
      await tx.messengerLink.deleteMany({
        where: { platform: 'BALE', chatId: start.chatId, userId: { not: linkToken.userId } },
      })
      await tx.messengerLink.upsert({
        where: { userId_platform: { userId: linkToken.userId, platform: 'BALE' } },
        update: { chatId: start.chatId, lastUsedAt: new Date() },
        create: { userId: linkToken.userId, platform: 'BALE', chatId: start.chatId, lastUsedAt: new Date() },
      })
      await tx.messengerLinkToken.update({ where: { id: linkToken.id }, data: { usedAt: new Date() } })

      try {
        await bot.sendMessage(start.chatId, linkedReply('BALE'))
      } catch (error) {
        // پیوند خودش ثبت شد؛ فقط پاسخ به کاربر نرسید — این دلیلی برای crash یا رول‌بک نیست.
        console.error('[messenger-sync] bale reply failed', { reason: error instanceof Error ? error.message : error })
      }
    }

    if (shared && updates.length >= SHARED_BOT_ACK_BATCH_THRESHOLD) {
      const staleCutoffSec = Math.floor((Date.now() - SHARED_BOT_ACK_STALE_MS) / 1000)
      let ackOffset: bigint | null = null
      for (const update of updates) {
        const date = update.message?.date
        if (typeof date !== 'number' || date >= staleCutoffSec) continue
        const candidate = BigInt(update.update_id ?? 0) + BigInt(1)
        if (ackOffset === null || candidate > ackOffset) ackOffset = candidate
      }
      if (ackOffset !== null) {
        try {
          await bot.getUpdates(Number(ackOffset))
        } catch (error) {
          // ack فقط بهینه‌سازی صف مشترک است؛ شکستش نباید این دور سنک را خراب کند.
          console.error('[messenger-sync] bale ack failed', { reason: error instanceof Error ? error.message : error })
        }
      }
    }

    await tx.messengerCursor.upsert({
      where: { platform: 'BALE' },
      update: { offset: maxUpdateId },
      create: { platform: 'BALE', offset: maxUpdateId },
    })
  })
}

/** خوانشی که env ندارد یعنی ربات تنظیم نشده — بی crash، فقط هیچ کاری نکن. */
async function syncRubika(): Promise<void> {
  const token = process.env.SMART_ORG_RUBIKA_BOT_TOKEN
  const username = process.env.SMART_ORG_RUBIKA_BOT_USERNAME
  if (!token || !username) return

  const bot = createMessengerBot('RUBIKA', { token, username, baseUrl: process.env.SMART_ORG_RUBIKA_BOT_BASE_URL })

  await db.$transaction(async (tx) => {
    // همان قفل سراسری، یک کلید جدا برای روبیکا — دو سنک هم‌زمان روی همین
    // پلتفرم نباید هر دو تصمیم به cursor تازه بگیرند.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('MessengerSync:RUBIKA'))`

    const cursorRow = await tx.messengerCursor.findUnique({ where: { platform: 'RUBIKA' } })
    const cursor = cursorRow?.cursorText ?? undefined

    let updates: unknown[]
    try {
      updates = await bot.getUpdates(cursor)
    } catch (error) {
      console.error('[messenger-sync] rubika getUpdates failed', { reason: error instanceof Error ? error.message : error })
      return
    }

    for (const update of updates) {
      const start = bot.parseStart(update)
      if (!start) continue
      if (!isSmartOrgPayload(start.payload)) continue

      const linkToken = await tx.messengerLinkToken.findUnique({ where: { payload: start.payload } })
      if (!linkToken || linkToken.usedAt || linkToken.expiresAt < new Date()) continue

      await tx.messengerLink.deleteMany({
        where: { platform: 'RUBIKA', chatId: start.chatId, userId: { not: linkToken.userId } },
      })
      await tx.messengerLink.upsert({
        where: { userId_platform: { userId: linkToken.userId, platform: 'RUBIKA' } },
        update: { chatId: start.chatId, lastUsedAt: new Date() },
        create: { userId: linkToken.userId, platform: 'RUBIKA', chatId: start.chatId, lastUsedAt: new Date() },
      })
      await tx.messengerLinkToken.update({ where: { id: linkToken.id }, data: { usedAt: new Date() } })

      try {
        await bot.sendMessage(start.chatId, linkedReply('RUBIKA'))
      } catch (error) {
        console.error('[messenger-sync] rubika reply failed', { reason: error instanceof Error ? error.message : error })
      }
    }

    // ربات اختصاصی، بی صف مشترک ⇒ cursor عادی: همیشه جلو می‌رود (نه فقط
    // روی دسته‌های بزرگ مثل بله). نبودن `next_offset_id` در پاسخ (دسته‌ی
    // خالی) یعنی چیزی برای جلو بردن نیست — cursor قبلی همان‌طور می‌ماند.
    const next = bot.nextCursor?.()
    if (next !== undefined) {
      await tx.messengerCursor.upsert({
        where: { platform: 'RUBIKA' },
        update: { cursorText: next },
        create: { platform: 'RUBIKA', offset: BigInt(0), cursorText: next },
      })
    }
  })
}

/** همگام‌سازی update های این پلتفرم با `MessengerLink` — کارت ۱۲ fixes-0821. */
export async function syncUpdates(platform: MessengerPlatform): Promise<void> {
  if (platform === 'BALE') return syncBale()
  return syncRubika()
}
