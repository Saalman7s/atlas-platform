// GET /api/auth/messenger/status?payload=… — کارت ۸الف fixes-0821 (فقط بله)،
// عمومی‌شده در کارت ۱۲ (بله و روبیکا). پس از `syncUpdates(token.platform)`، به
// UI (کارت ۸ب) می‌گوید آیا کاربر هنوز ربات این پلتفرم را start نکرده یا همین
// الان وصل شد — پلتفرم از خودِ توکن خوانده می‌شود، نه هاردکد.
//
// 🔴 مالکیت: این endpoint پیش از سشن کامل هم صدا زده می‌شود (مرحله‌ی رمز،
// پیش از کد تایید) — پس اثبات مالکیت یا «نشست ورود»ی است که login/start
// برگرداند (هدر x-login-challenge، همان JWE ی lib/auth-login-challenge.ts)
// یا یک سشن کامل (وقتی کاربر از داخل کنسول/unlock دوباره لینک می‌گیرد).
// بی هیچ‌کدام یا بی تطبیق userId با صاحب واقعی توکن ⇒ ۴۰۴ یکسان — نه وجود
// صاحب لو می‌رود نه نبودش.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { syncUpdates } from '@/lib/messenger/sync'
import { checkMessengerStatusRateLimit } from '@/lib/messenger/rate-limit'
import { verifyLoginChallenge } from '@/lib/auth-login-challenge'
import { currentUser } from '@/lib/current-user'

export const dynamic = 'force-dynamic'

const CHALLENGE_HEADER = 'x-login-challenge'

async function resolveOwnerUserId(req: NextRequest): Promise<string | null> {
  const session = await currentUser()
  if (session?.id) return session.id

  const challenge = req.headers.get(CHALLENGE_HEADER)
  if (!challenge) return null
  const decoded = await verifyLoginChallenge(challenge)
  return decoded?.userId ?? null
}

export async function GET(req: NextRequest) {
  const payload = req.nextUrl.searchParams.get('payload')
  if (!payload) {
    return NextResponse.json({ success: false, error: 'payload لازم است' }, { status: 400 })
  }

  if (!checkMessengerStatusRateLimit(payload)) {
    return NextResponse.json({ success: false, error: 'تعداد درخواست بیش از حد مجاز است' }, { status: 429 })
  }

  const ownerUserId = await resolveOwnerUserId(req)
  if (!ownerUserId) {
    return NextResponse.json({ success: false, error: 'دسترسی مجاز نیست' }, { status: 401 })
  }

  const token = await db.messengerLinkToken.findUnique({ where: { payload } })
  if (!token || token.userId !== ownerUserId) {
    return NextResponse.json({ success: false, error: 'یافت نشد' }, { status: 404 })
  }

  await syncUpdates(token.platform)

  const link = await db.messengerLink.findUnique({
    where: { userId_platform: { userId: ownerUserId, platform: token.platform } },
  })
  return NextResponse.json({ success: true, linked: !!link })
}
