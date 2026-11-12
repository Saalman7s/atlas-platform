// GET /api/account/messengers/status?payload=… — کارت ۱۴ fixes-0821 (SMO-M56).
// جانشین مسیر حذف‌شده‌ی `app/api/auth/messenger/status` (کارت ۸الف/۱۲): همان
// `syncUpdates(token.platform)` + `{linked}`، ولی مالکیت فقط با session کامل
// سنجیده می‌شود — نه «نشست ورود»ی که پیش از این کارت پیش از لاگین کامل هم
// معتبر بود (همان حفره‌ای که این کارت می‌بندد: پیوند دیگر پیش از session
// کامل قابل تایید نیست).
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { syncUpdates } from '@/lib/messenger/sync'
import { checkMessengerStatusRateLimit } from '@/lib/messenger/rate-limit'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return NextResponse.json({ error: 'احراز هویت نشدید' }, { status: 401 })

  const payload = req.nextUrl.searchParams.get('payload')
  if (!payload) return NextResponse.json({ error: 'payload لازم است' }, { status: 400 })

  if (!checkMessengerStatusRateLimit(payload)) {
    return NextResponse.json({ error: 'تعداد درخواست بیش از حد مجاز است' }, { status: 429 })
  }

  const token = await db.messengerLinkToken.findUnique({ where: { payload } })
  // ۴۰۴ یکسان برای «نیست» و «مال کس دیگری است» — نه وجود توکن لو می‌رود، نه صاحبش.
  if (!token || token.userId !== viewer.id) {
    return NextResponse.json({ error: 'یافت نشد' }, { status: 404 })
  }

  await syncUpdates(token.platform)

  const link = await db.messengerLink.findUnique({
    where: { userId_platform: { userId: viewer.id, platform: token.platform } },
  })
  return NextResponse.json({ linked: !!link })
}
