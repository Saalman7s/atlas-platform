// POST /api/console/unlock — کد پیامکی ⇒ توکن unlock (کارت ۲۹، DESIGN.md §۱
// تصمیم ۵–۶، §۳ T2/T3). دو کار هم‌زمان:
//   ۱) اگر کوکی دستگاه نیست: پین‌کردن دستگاه تازه (ثبت دستگاه = یک کد
//      پیامکی + نام‌گذاری — همان چیزی که کارت در مدل ۱ خواسته).
//   ۲) باز کردن یک کلاس فعل (read/write/destructive/spawn) برای ۱۵ دقیقه.
//
// 🔴 اگر کوکی دستگاه هست ولی در جدول نیست/باطل/مال کاربر دیگر است ⇒ ۴۰۴،
// حتی با کد درست — بی اینکه حتی کد بررسی شود (کارت: «دستگاه ناشناخته ⇒
// همه‌ی مسیرهای کنسول ۴۰۴ حتی با session معتبر و کد درست»). این دقیقاً آن
// قاعده است؛ تنها راهِ ورود، نبودِ کوکی از همان ابتدا است (ثبت دستگاه تازه).
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  checkUnlockRateLimit,
  recordUnlockAttempt,
  deviceHashOf,
  newDeviceSecret,
  readDeviceSecret,
  DEVICE_COOKIE,
  issueUnlockToken,
  UNLOCK_COOKIE,
  UNLOCK_TTL_MS,
  CONSOLE_VERB_CLASSES,
  assertInstanceInScope,
  defaultInstanceKey,
  type ConsoleVerbClass,
} from '@/lib/console/auth'
import { verifyConsoleOTP } from '@/lib/console/auth/otp'
import { db } from '@/lib/db'
import { logConsoleAudit } from '@/lib/console/audit'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

interface UnlockBody {
  code?: string
  verbClass?: string
  deviceLabel?: string
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  // کارت ۶۲: دستگاه هنوز پین نشده (یا در حال پین‌شدن است) ⇒ `getConsoleGate`
  // باید بی چکِ دستگاه صدا شود — دامنه (`scope`) همان‌جا تصمیم می‌گیرد.
  const gate = await getConsoleGate(req, { requireDevice: false })
  if (!gate.ok) return consoleNotFound()
  const user = gate.user

  const nonce = req.headers.get(CONSOLE_NONCE_HEADER)
  if (!consumeConsoleNonce(nonce, user.id)) {
    return NextResponse.json({ success: false, error: 'nonce نامعتبر' }, { status: 403 })
  }

  // این route هیچ نمونه‌ی مشخصی را هدف نمی‌گیرد (unlock فقط هویت/دستگاهِ
  // خودِ کاربر را تأیید می‌کند) — فراخوانیِ دفاعی/برای یکدستیِ الگو با
  // بقیه‌ی ۱۱ route.
  const scopeInstance = gate.scope.kind === 'own' ? gate.scope.instance : defaultInstanceKey()
  if (!assertInstanceInScope(gate, scopeInstance)) return consoleNotFound()

  const body = (await req.json().catch(() => null)) as UnlockBody | null
  const code = body?.code?.trim()
  const verbClass = body?.verbClass as ConsoleVerbClass | undefined
  if (!code || !verbClass || !CONSOLE_VERB_CLASSES.includes(verbClass)) {
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')

  // دستگاهِ موجود-ولی-ناشناخته ⇒ ۴۰۴ فوری، بی بررسی کد (کارت، تست ۴).
  const existingSecret = readDeviceSecret(req)
  let existingDevice: { id: string; userId: string; revokedAt: Date | null } | null = null
  if (existingSecret) {
    existingDevice = await db.consoleDevice.findUnique({ where: { deviceHash: deviceHashOf(existingSecret) } })
    if (!existingDevice || existingDevice.userId !== user.id || existingDevice.revokedAt) {
      await logConsoleAudit({
        actorUserId: user.id,
        actorIp: ip,
        userAgent: ua,
        verb: 'UNLOCK_DENY',
        result: 'DENY',
        argv: { reason: 'unknown-device', instance: scopeInstance, scope: gate.scope.kind },
      })
      return NextResponse.json({ success: false, error: 'یافت نشد' }, { status: 404 })
    }
  }

  if (!checkUnlockRateLimit(user.id)) {
    await logConsoleAudit({
      actorUserId: user.id,
      actorIp: ip,
      userAgent: ua,
      verb: 'UNLOCK_DENY',
      result: 'DENY',
      argv: { reason: 'rate-limited', instance: scopeInstance, scope: gate.scope.kind },
    })
    return NextResponse.json({ success: false, error: 'تعداد تلاش بیش از حد مجاز — ۱۰ دقیقه بعد دوباره تلاش کنید' }, { status: 429 })
  }

  const verify = await verifyConsoleOTP(user.mobile, code)
  if (!verify.ok) {
    recordUnlockAttempt(user.id)
    await logConsoleAudit({
      actorUserId: user.id,
      actorIp: ip,
      userAgent: ua,
      verb: 'UNLOCK_DENY',
      result: 'DENY',
      argv: { reason: verify.error, instance: scopeInstance, scope: gate.scope.kind },
    })
    return NextResponse.json({ success: false, error: verify.error }, { status: 401 })
  }

  const token = issueUnlockToken(user.id, verbClass)

  let enrolledNewDevice = false
  let deviceSecretForCookie: string | null = null

  if (existingDevice) {
    await db.consoleDevice.update({ where: { id: existingDevice.id }, data: { lastSeenAt: new Date() } })
  } else {
    deviceSecretForCookie = newDeviceSecret()
    const device = await db.consoleDevice.create({
      data: {
        userId: user.id,
        deviceHash: deviceHashOf(deviceSecretForCookie),
        label: body?.deviceLabel?.trim() || `دستگاه ثبت‌شده ${new Date().toLocaleDateString('fa-IR')}`,
      },
    })
    enrolledNewDevice = true
    await logConsoleAudit({
      actorUserId: user.id,
      actorIp: ip,
      userAgent: ua,
      verb: 'DEVICE_ENROLL',
      result: 'OK',
      argv: { deviceId: device.id, label: device.label, instance: scopeInstance, scope: gate.scope.kind },
    })
  }

  await logConsoleAudit({
    actorUserId: user.id,
    actorIp: ip,
    userAgent: ua,
    verb: 'UNLOCK_OK',
    result: 'OK',
    argv: { verbClass, enrolledNewDevice, instance: scopeInstance, scope: gate.scope.kind },
  })

  const res = NextResponse.json({ success: true, enrolledNewDevice })
  const secure = req.nextUrl.protocol === 'https:'

  res.cookies.set(UNLOCK_COOKIE, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: UNLOCK_TTL_MS / 1000,
  })

  if (deviceSecretForCookie) {
    res.cookies.set(DEVICE_COOKIE, deviceSecretForCookie, {
      httpOnly: true,
      sameSite: 'strict',
      secure,
      path: '/',
      maxAge: 400 * 24 * 60 * 60, // سقف مجاز مرورگرها برای کوکی — همان چیزی که برای «پین دستگاه» می‌خواهیم
    })
  }

  return res
}
