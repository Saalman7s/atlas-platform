// POST /api/console/actions/stop — card ۳۰'s `stop` verb (T9: "خطای
// انسانی: stop روی سشن اشتباه"). Same gate/CSRF/step-up shape as `message`,
// class `destructive`. `confirmWorking` is the SECOND confirmation the UI
// must have already shown (name + state) before this request is sent —
// this route still enforces it itself, never trusting the client alone.
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  verifyUnlockToken,
  UNLOCK_COOKIE,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { isValidStation, isValidShortId, consoleWriteFetch, clientIp, ConsoleUpstreamError } from '../_lib'

export const dynamic = 'force-dynamic'

interface StopBody {
  station?: string
  short?: string
  confirmWorking?: boolean
  /** کارت ۶۲: نمونه‌ی هدف — بی این فیلد (UI کارت ۶۶ هنوز نمی‌فرستدش)
   * پیش‌فرض نمونه‌ی پیش‌فرض/پس‌روی‌سازگار است. */
  instance?: string
}

export async function POST(req: NextRequest) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const nonce = req.headers.get(CONSOLE_NONCE_HEADER)
  if (!consumeConsoleNonce(nonce, gate.user.id)) {
    return NextResponse.json({ success: false, error: 'nonce نامعتبر' }, { status: 403 })
  }

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')

  const body = (await req.json().catch(() => null)) as StopBody | null
  const station = body?.station?.trim()
  const short = body?.short?.trim()
  const confirmWorking = body?.confirmWorking === true

  if (!station || !short || !isValidStation(station) || !isValidShortId(short)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'STOP',
      result: 'ERROR',
      argv: { reason: 'invalid_input' },
    })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  const unlockToken = req.cookies.get(UNLOCK_COOKIE)?.value ?? null
  const unlock = verifyUnlockToken(unlockToken, gate.user.id, 'destructive')
  if (!unlock) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'STOP',
      result: 'DENY',
      argv: { reason: 'no_unlock' },
    })
    return NextResponse.json(
      { success: false, error: 'نیاز به تایید دومرحله‌ای', requiresUnlock: true, verbClass: 'destructive' },
      { status: 403 }
    )
  }

  const instanceKey = body?.instance?.trim() || defaultInstanceKey()
  if (!assertInstanceInScope(gate, instanceKey)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'STOP',
      result: 'ERROR',
      argv: { reason: 'instance_out_of_scope', instance: instanceKey, scope: gate.scope.kind },
    })
    return consoleNotFound()
  }
  const instance = getConsoleInstance(instanceKey)
  if (!instance || !instance.token) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'STOP',
      result: 'ERROR',
      argv: { reason: 'not_configured', instance: instanceKey },
    })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  try {
    const { status, json } = await consoleWriteFetch(instance, `/sessions/${station}/${short}/stop`, unlockToken as string, {
      confirmWorking,
    })

    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'STOP',
      result: status === 200 ? 'OK' : 'ERROR',
      argv: { confirmWorking, upstreamStatus: status, state: json?.state ?? null, instance: instanceKey, scope: gate.scope.kind },
    })

    if (status === 409) {
      // Session is `working` and `confirmWorking` was not set — the UI's
      // cue to show the second confirmation, not a generic error.
      return NextResponse.json({ success: false, error: 'سشن در حال کار است', sessionWorking: true }, { status: 409 })
    }
    if (status !== 200) {
      return NextResponse.json({ success: false, error: (json?.error as string) ?? 'خطای کنسول' }, { status: 502 })
    }
    return NextResponse.json({ success: true, state: json?.state ?? 'stopped' })
  } catch (error) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'STOP',
      result: 'ERROR',
      argv: { confirmWorking, message: error instanceof Error ? error.message : String(error) },
    })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' }, { status: 200 })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 200 })
  }
}
