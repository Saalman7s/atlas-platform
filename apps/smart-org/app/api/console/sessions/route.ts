// GET /api/console/sessions — card ۲۸ (read-only). Lists every background
// session across all configured stations, straight from session-console
// (card ۲۷). This directory defines no write verb, anywhere — the pack's
// acceptance grep for a POST handler under `api/console/sessions` must
// find nothing.
//
// کارت ۶۲: فن‌اوت فقط روی نمونه‌های درون `scope` — `OWNER`/`PlatformAdmin`
// همه‌ی نمونه‌ها (رفتار امروز، بیت‌به‌بیت)، عضوِ معمولی فقط نمونه‌ی خودش.
// `scope.kind==='own'` با نمونه‌ای که از env ناپدید شده ⇒ `consoleNotFound`.
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound, assertInstanceInScope, instancesInScope } from '@/lib/console/auth'
import { logConsoleAudit } from '@/lib/console/audit'
import { getSessionsFor, ConsoleUpstreamError } from '@/lib/console/client'
import { getConsoleStationLabel } from '@/lib/ai/stations'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function GET(req: NextRequest) {
  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')

  // 🔴 Card's rule, lifted from `audit.ts`'s own doc comment: every console
  // request — reads too — writes one row. Logged after the gate so a
  // denied/unauthorized request (handled above, before `gate.ok` narrows
  // `gate.user`) never reaches here with no user to attribute it to.
  const audit = (result: 'OK' | 'ERROR', extra?: Record<string, unknown>) =>
    logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      verb: 'SESSIONS_LIST',
      result,
      argv: { scope: gate.scope.kind, ...extra },
    })

  const instances = instancesInScope(gate.scope)
  if (gate.scope.kind === 'own' && instances.length === 0) {
    // نمونه‌ی این عضو بین لحظه‌ی گیت و این فراخوانی از env ناپدید شده —
    // دفاعی، نه مسیر عادی.
    await audit('ERROR', { reason: 'instance_not_configured', instance: gate.scope.instance })
    return consoleNotFound()
  }
  // فراخوانیِ دفاعی/یکدستی با بقیه‌ی ۱۱ route: هر نمونه‌ی برگشته از
  // `instancesInScope` طبق تعریف خودِ آن تابع قبلاً در دامنه است.
  if (!instances.every((instance) => assertInstanceInScope(gate, instance.key))) {
    await audit('ERROR', { reason: 'instance_out_of_scope' })
    return consoleNotFound()
  }

  if (!instances.some((instance) => Boolean(instance.token))) {
    await audit('ERROR', { reason: 'not_configured' })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  try {
    const { sessions, failed } = await getSessionsFor(instances)
    await audit('OK', { count: sessions.length, failed: failed.map((f) => f.instance) })
    // کارت ۶۶: `instances` — کلیدِ همه‌ی نمونه‌های درون دامنه، حتی اگر سشنی ندارند.
    // UI از این برای نمایشِ badge ی نمونه (وقتی بیش از یک نمونه) و هشدارِ نمونه‌ی بی‌دسترس استفاده می‌کند.
    const instanceKeys = instances.map((i) => i.key)

    // کارت SMO-M28: فقط نمونه‌های مربوط به کاربر را نشان بده، حتی برای OWNER
    let responseFailedArray = failed
    if (gate.scope.kind === 'own') {
      // عضو معمولی: فقط نمونه‌ی خودش
      const ownScope = gate.scope as { kind: 'own'; instance: string }
      responseFailedArray = failed.filter((f) => f.instance === ownScope.instance)
    } else {
      // OWNER/PlatformAdmin: فقط نمونه‌ی خودش (اگر linuxUser تعیین شده است)
      if (gate.user.linuxUser) {
        responseFailedArray = failed.filter((f) => f.instance === gate.user.linuxUser)
      } else {
        responseFailedArray = []
      }
    }

    const labelledSessions = sessions.map((row) => ({
      ...row,
      stationLabel: getConsoleStationLabel(row.station),
    }))
    return NextResponse.json({
      success: true,
      configured: true,
      sessions: labelledSessions,
      failed: responseFailedArray,
      instances: instanceKeys,
    })
  } catch (error) {
    await audit('ERROR', { message: error instanceof Error ? error.message : String(error) })
    if (error instanceof ConsoleUpstreamError) {
      // Never a bare 500 — the upstream being unreachable is an expected,
      // user-facing state ("کنسول در دسترس نیست"), not a server bug.
      return NextResponse.json({ success: false, configured: true, error: 'کنسول در دسترس نیست' }, { status: 200 })
    }
    return NextResponse.json({ success: false, configured: true, error: 'خطای غیرمنتظره' }, { status: 200 })
  }
}
