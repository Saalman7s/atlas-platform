// POST /api/console/actions/message — card ۳۰'s "پیام (الگوی قاصد)" verb.
// Gate → nonce/origin (CSRF, card ۲۹'s T3) → step-up unlock (class `write`)
// → forward to `services/session-console`'s own
// `POST /sessions/:station/:short/message` with the raw unlock token as
// `X-Console-Unlock` → audit log (full message text, per bullet ۱۹).
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  issueUnlockToken,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { isValidStation, isValidShortId, consoleWriteFetch, clientIp, ConsoleUpstreamError } from '../_lib'

export const dynamic = 'force-dynamic'

interface MessageBody {
  station?: string
  short?: string
  text?: string
  /** کارت ۶۲: نمونه‌ی هدف — بی این فیلد (UI کارت ۶۶ هنوز نمی‌فرستدش)
   * پیش‌فرض نمونه‌ی پیش‌فرض/پس‌روی‌سازگار است. */
  instance?: string
  /** SMO-M35/B: ارسال فوری یا با انتظار بیکاری. پیش‌فرض 'wait'. */
  mode?: 'wait' | 'urgent'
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

  const body = (await req.json().catch(() => null)) as MessageBody | null
  const station = body?.station?.trim()
  const short = body?.short?.trim()
  const text = body?.text
  const mode: 'wait' | 'urgent' = body?.mode === 'urgent' ? 'urgent' : 'wait'

  if (!station || !short || !isValidStation(station) || !isValidShortId(short) || typeof text !== 'string' || !text.trim()) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'MESSAGE',
      result: 'ERROR',
      argv: { reason: 'invalid_input' },
    })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  // SMO-M30/7: folded into the session condition - an authenticated
  // gate with a registered device IS write/spawn/destructive authority
  // now (no separate 15-minute OTP step-up). Still mints the same
  // HMAC token `services/session-console` independently verifies -
  // only the trigger for minting it changed, not the wire contract.
  const unlockToken = issueUnlockToken(gate.user.id, 'write')

  // کارت ۶۲ — نمونه‌ی هدف از ورودی، نه از گیت: اگر در دامنه نیست ⇒ ۴۰۴ (نه
  // ۴۰۳) و نه خطای «تنظیم نشده». «این تابع، یک جا»: تصمیم فقط اینجا و فقط
  // با `assertInstanceInScope`.
  const instanceKey = body?.instance?.trim() || defaultInstanceKey()
  if (!assertInstanceInScope(gate, instanceKey)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'MESSAGE',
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
      verb: 'MESSAGE',
      result: 'ERROR',
      argv: { reason: 'not_configured', instance: instanceKey },
    })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  try {
    const { status, json } = await consoleWriteFetch(instance, `/sessions/${station}/${short}/message`, unlockToken as string, {
      text,
      mode,
    })
    const delivered = status === 200 && json?.delivered === true

    // 🔴 Card bullet ۱۹: full text stays in the audit log, with a
    // confidentiality note — this `argv` field IS that record, never
    // trimmed/redacted (the audit log's own confidentiality is a reader
    // permission, not something this writer enforces).
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'MESSAGE',
      result: delivered ? 'OK' : 'ERROR',
      argv: {
        text,
        mode,
        upstreamStatus: status,
        delivered,
        evidence: json?.evidence ?? null,
        reason: json?.reason ?? null,
        instance: instanceKey,
        scope: gate.scope.kind,
      },
    })

    if (status !== 200) {
      return NextResponse.json(
        { success: false, error: (json?.error as string) ?? 'خطای کنسول' },
        { status: status >= 400 && status < 600 ? status : 502 }
      )
    }
    return NextResponse.json({ success: true, delivered, evidence: json?.evidence ?? null, reason: json?.reason ?? null, queued: json?.queued ?? false, interrupt: json?.interrupt ?? null })
  } catch (error) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'MESSAGE',
      result: 'ERROR',
      argv: { text, message: error instanceof Error ? error.message : String(error) },
    })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' }, { status: 200 })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 200 })
  }
}
