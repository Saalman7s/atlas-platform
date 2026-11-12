// `/api/account/messengers` — کارت ۱۴ fixes-0821 (SMO-M56). از این کارت به
// بعد تنها جایی که پیوند «اتصال به ربات» ساخته یا قطع می‌شود: همیشه با
// session ی کامل NextAuth (`currentUser()`)، هیچ‌وقت در مرحله‌ی ورود.
//
// Source (الگو): app/api/account/profile/route.ts — همان `currentUser()` +
// `err()` + `NextResponse.json`.
//
//  GET    ⇒ { platforms: [{platform, available, linked, linkedAt?}], preference }
//  POST   {platform} ⇒ { deepLink, payload }  — توکن ۱۰ دقیقه‌ای، سقف ۵/ساعت (lib/messenger/link.ts)
//  DELETE ?platform=  ⇒ قطع پیوند؛ اگر ترجیح کاربر همان پلتفرم بود ⇒ AUTO
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { db, MessengerPlatform } from '@/lib/db'
import { botEnvFor, issueAccountLink } from '@/lib/messenger/link'

export const dynamic = 'force-dynamic'

type Platform = (typeof MessengerPlatform)[keyof typeof MessengerPlatform]

function err(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

const PLATFORMS: Platform[] = Object.values(MessengerPlatform)

function isMessengerPlatform(value: unknown): value is Platform {
  return typeof value === 'string' && (PLATFORMS as string[]).includes(value)
}

export async function GET() {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)

  const [links, user] = await Promise.all([
    db.messengerLink.findMany({ where: { userId: viewer.id }, select: { platform: true, linkedAt: true } }),
    db.user.findUnique({ where: { id: viewer.id }, select: { loginCodePreference: true } }),
  ])
  const linkByPlatform = new Map(links.map((l) => [l.platform, l]))

  const platforms = PLATFORMS.map((platform) => {
    const link = linkByPlatform.get(platform)
    return {
      platform,
      available: !!botEnvFor(platform),
      linked: !!link,
      ...(link ? { linkedAt: link.linkedAt } : {}),
    }
  })

  return NextResponse.json({ platforms, preference: user?.loginCodePreference ?? 'AUTO' })
}

export async function POST(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return err('داده نامعتبر', 422)
  }
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>
  if (!isMessengerPlatform(b.platform)) return err('پلتفرم نامعتبر است', 422)

  const result = await issueAccountLink(viewer.id, b.platform)
  if (!result.ok) return err(result.error, result.status)

  return NextResponse.json({ deepLink: result.link.deepLink, payload: result.link.payload })
}

export async function DELETE(req: NextRequest) {
  const viewer = await currentUser()
  if (!viewer?.id) return err('احراز هویت نشدید', 401)

  const platform = req.nextUrl.searchParams.get('platform')
  if (!isMessengerPlatform(platform)) return err('پلتفرم نامعتبر است', 422)

  const existing = await db.messengerLink.findUnique({ where: { userId_platform: { userId: viewer.id, platform } } })
  if (!existing) return err('این پلتفرم وصل نیست', 404)

  await db.$transaction(async (tx) => {
    await tx.messengerLink.delete({ where: { userId_platform: { userId: viewer.id, platform } } })
    // ترجیح کاربر همین پلتفرم بود ⇒ بی پیوند بی‌معنا می‌شود، برمی‌گردد به AUTO.
    const preferenceStep = platform === 'BALE' ? 'BALE_BOT' : 'RUBIKA_BOT'
    await tx.user.updateMany({
      where: { id: viewer.id, loginCodePreference: preferenceStep },
      data: { loginCodePreference: 'AUTO' },
    })
  })

  return NextResponse.json({ success: true })
}
