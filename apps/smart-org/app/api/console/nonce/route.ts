// GET /api/console/nonce — نانس یک‌بارمصرف CSRF برای فعل‌های POST کنسول
// (DESIGN.md §۳ T3، کارت ۲۹). خودِ این مسیر device-gated نیست — باید قبل از
// پین‌شدن اولین دستگاه هم کار کند (بدون نانس، unlock حتی برای اولین بار
// ممکن نیست).
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { isAllowedOrigin, issueConsoleNonce } from '@/lib/console/auth'
import { logConsoleAudit } from '@/lib/console/audit'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function GET(req: NextRequest) {
  // سخت‌تر از چیزی که کارت برای GET خواسته بود (کارت فقط POST را به Origin
  // مقید کرده بود) — نانس بی‌فایده است مگر همان Origin بعداً در unlock هم
  // تأیید شود، ولی صدور رایگانش به مبدأ بیگانه هم دلیلی ندارد.
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  const user = await currentUser()
  if (!user?.id || !(user.role === 'OWNER' || user.isPlatformAdmin)) {
    // ۴۰۴ نه ۴۰۱: وجود کنسول برای کاربر غیرمجاز لو نمی‌رود
    return NextResponse.json({ success: false, error: 'یافت نشد' }, { status: 404 })
  }

  const nonce = issueConsoleNonce(user.id)

  await logConsoleAudit({
    actorUserId: user.id,
    actorIp: clientIp(req),
    userAgent: req.headers.get('user-agent'),
    verb: 'NONCE',
    result: 'OK',
  })

  return NextResponse.json({ success: true, nonce })
}
