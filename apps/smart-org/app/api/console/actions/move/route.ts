// POST /api/console/actions/move — SMO-M37 m6. Same gate/origin/nonce/
// unlock shape as `stop` (class `destructive`). Non-OWNER callers are
// further restricted to their today-schedule's station list.
import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { isValidStation, isValidShortId, clientIp } from '../_lib'
import { loadSchedule } from '@/lib/console/station-move/schedule'
import { tehranWeekday } from '@/lib/console/station-move/weekday'
import { performMove } from '@/lib/console/station-move/perform'

export const dynamic = 'force-dynamic'

interface MoveBody {
  station?: string
  short?: string
  to?: string
  wait?: boolean
  /** نمونه‌ی هدف — پیش‌فرض نمونه‌ی پیش‌فرض/پس‌روی‌سازگار */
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

  const body = (await req.json().catch(() => null)) as MoveBody | null
  const station = body?.station?.trim()
  const short = body?.short?.trim()
  const to = body?.to?.trim()
  const wait = body?.wait === true

  if (!station || !short || !to || !isValidStation(station) || !isValidShortId(short) || !isValidStation(to)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'MOVE',
      result: 'ERROR',
      argv: { reason: 'invalid_input' },
    })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  const instanceKey = body?.instance?.trim() || defaultInstanceKey()
  if (!assertInstanceInScope(gate, instanceKey)) {
    await logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'MOVE',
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
      verb: 'MOVE',
      result: 'ERROR',
      argv: { reason: 'not_configured', instance: instanceKey },
    })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  // Non-OWNER: `to` must be in today's allowed station list (card must:, 2nd bullet)
  if (gate.scope.kind === 'own') {
    const schedule = await loadSchedule(gate.user.id)
    const todayIdx = tehranWeekday()
    const todayRow = schedule[todayIdx]
    if (!todayRow || !todayRow.stations.includes(to)) {
      await logConsoleAudit({
        actorUserId: gate.user.id,
        actorIp: ip,
        userAgent: ua,
        station,
        sessionShortId: short,
        verb: 'MOVE',
        result: 'DENY',
        argv: { reason: 'station_not_in_today_schedule', to, instance: instanceKey },
      })
      return NextResponse.json({ success: false, error: 'این ایستگاه امروز برای شما مجاز نیست' }, { status: 403 })
    }
  }

  const result = await performMove({
    instance,
    station,
    short,
    to,
    wait,
    actorUserId: gate.user.id,
    trigger: 'manual',
    ip,
    ua,
  })

  // Map performMove result to HTTP response (Decision 7 Persian mapping)
  if ('moved' in result && result.moved) {
    return NextResponse.json(result)
  }
  if ('queued' in result && result.queued) {
    return NextResponse.json({ success: true, queued: true, reason: result.reason }, { status: 202 })
  }
  if ('busy' in result && result.busy) {
    return NextResponse.json({ success: false, busy: true, reason: result.reason }, { status: 409 })
  }
  if ('quotaExhausted' in result && result.quotaExhausted) {
    return NextResponse.json({ success: false, error: result.error }, { status: 409 })
  }
  if ('stoppedOnly' in result && result.stoppedOnly) {
    return NextResponse.json({ success: false, error: result.error }, { status: 502 })
  }
  // Generic error — all discriminated branches above exhausted
  const errResult = result as { success: false; error: string }
  return NextResponse.json({ success: false, error: errResult.error }, { status: 502 })
}
