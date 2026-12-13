import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/bonyad/lib/db'
import { areValidPushKeys, isAllowedPushEndpoint } from '@/lib/web-push'

const OS_NAMES: Record<string, string> = {
  ios: 'آیفون/iPad',
  android: 'اندروید',
  windows: 'ویندوز',
  macos: 'مک',
  linux: 'لینوکس',
}

const BROWSER_NAMES: Record<string, string> = {
  edge: 'اج',
  opera: 'اپرا',
  samsung: 'سامسونگ',
  firefox: 'فایرفاکس',
  chrome: 'کروم',
  safari: 'سافاری',
}

// Turn a raw user agent into a short, readable device label.
function deviceLabel(userAgent: string | null): string {
  if (!userAgent) return 'دستگاه ناشناس'

  const os = /iphone|ipad|ipod/i.test(userAgent)
    ? 'ios'
    : /android/i.test(userAgent)
      ? 'android'
      : /windows/i.test(userAgent)
        ? 'windows'
        : /macintosh|mac os x/i.test(userAgent)
          ? 'macos'
          : /linux/i.test(userAgent)
            ? 'linux'
            : null

  const browser = /edg\//i.test(userAgent)
    ? 'edge'
    : /opr\/|opera/i.test(userAgent)
      ? 'opera'
      : /samsungbrowser/i.test(userAgent)
        ? 'samsung'
        : /firefox|fxios/i.test(userAgent)
          ? 'firefox'
          : /chrome|crios/i.test(userAgent)
            ? 'chrome'
            : /safari/i.test(userAgent)
              ? 'safari'
              : null

  if (browser && os) return `${BROWSER_NAMES[browser]} روی ${OS_NAMES[os]}`
  if (browser) return BROWSER_NAMES[browser]
  if (os) return OS_NAMES[os]
  return 'دستگاه ناشناس'
}

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const subscriptions = await db.pushSubscription.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: 20,
    select: { id: true, userAgent: true, createdAt: true },
  })

  return NextResponse.json({
    count: subscriptions.length,
    devices: subscriptions.map((item) => ({
      id: item.id,
      label: deviceLabel(item.userAgent),
      createdAt: item.createdAt,
    })),
  })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const userId = session?.user?.id
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const endpoint = typeof body?.endpoint === 'string' ? body.endpoint : ''
  const p256dh = typeof body?.keys?.p256dh === 'string' ? body.keys.p256dh : ''
  const auth = typeof body?.keys?.auth === 'string' ? body.keys.auth : ''
  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json({ error: 'subscription is required' }, { status: 400 })
  }
  if (!isAllowedPushEndpoint(endpoint)) {
    return NextResponse.json({ error: 'آدرس پوش مجاز نیست.' }, { status: 400 })
  }
  if (!areValidPushKeys(p256dh, auth)) return NextResponse.json({ error: 'کلیدهای اشتراک پوش معتبر نیستند.' }, { status: 400 })

  const userAgent = req.headers.get('user-agent')?.slice(0, 300) || null
  const saved = await db.$transaction(async (tx) => {
    const data = { userId, p256dh, auth, userAgent, lastUsedAt: new Date() }
    const created = await tx.pushSubscription.createMany({ data: { endpoint, ...data }, skipDuplicates: true })
    if (created.count) return true
    const updated = await tx.pushSubscription.updateMany({
      where: { endpoint, OR: [{ userId }, { p256dh, auth }] },
      data,
    })
    return updated.count === 1
  })
  if (!saved) return NextResponse.json({ error: 'این اشتراک با اطلاعات دستگاه هم‌خوانی ندارد.' }, { status: 409 })

  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const id = typeof body?.id === 'string' ? body.id : req.nextUrl.searchParams.get('id')
  const endpoint = typeof body?.endpoint === 'string' ? body.endpoint : ''

  if (id) {
    await db.pushSubscription.deleteMany({ where: { id, userId: session.user.id } })
  } else if (endpoint) {
    await db.pushSubscription.deleteMany({ where: { endpoint, userId: session.user.id } })
  } else {
    return NextResponse.json({ error: 'id or endpoint is required' }, { status: 400 })
  }

  return NextResponse.json({ ok: true })
}
