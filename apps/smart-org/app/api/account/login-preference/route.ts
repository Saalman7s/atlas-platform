// PATCH /api/account/login-preference {preference} — کارت ۱۴ fixes-0821
// (SMO-M56). کاربر کانال کد ورود خودش را انتخاب می‌کند؛ `BALE_BOT`/`RUBIKA_BOT`
// فقط وقتی پذیرفته می‌شوند که کاربر همان پلتفرم را واقعاً وصل کرده باشد —
// وگرنه انتخابی بی‌اثر و گمراه‌کننده می‌شد (کد به جایی می‌رود که کاربر فکر
// می‌کند دیگر نمی‌رود). `SAFIR`/`AUTO` بی این قید، چون `SAFIR` بی پیوند هم
// مستقیم به موبایل کار می‌کند.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { db, LoginCodePreference, type MessengerPlatform } from '@/lib/db'

export const dynamic = 'force-dynamic'

function err(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

type Preference = (typeof LoginCodePreference)[keyof typeof LoginCodePreference]
const PREFERENCES: Preference[] = Object.values(LoginCodePreference)

const LINK_REQUIRED_PLATFORM: Partial<Record<Preference, MessengerPlatform>> = {
  BALE_BOT: 'BALE',
  RUBIKA_BOT: 'RUBIKA',
}

export async function PATCH(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return err('داده نامعتبر', 422)
  }
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>
  const preference = b.preference
  if (typeof preference !== 'string' || !(PREFERENCES as string[]).includes(preference)) {
    return err('ترجیح نامعتبر است', 422)
  }

  const requiredPlatform = LINK_REQUIRED_PLATFORM[preference as Preference]
  if (requiredPlatform) {
    const link = await db.messengerLink.findUnique({
      where: { userId_platform: { userId: viewer.id, platform: requiredPlatform } },
    })
    if (!link) {
      const label = requiredPlatform === 'BALE' ? 'بله' : 'روبیکا'
      return err(`ابتدا دستیار سازمان در ${label} را وصل کنید`, 400)
    }
  }

  await db.user.update({ where: { id: viewer.id }, data: { loginCodePreference: preference as Preference } })
  return NextResponse.json({ success: true, preference })
}
