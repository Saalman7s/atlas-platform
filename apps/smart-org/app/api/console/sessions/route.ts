// GET /api/console/sessions — card ۲۸ (read-only). Lists every background
// session across all configured stations, straight from session-console
// (card ۲۷). This directory defines no write verb, anywhere — the pack's
// acceptance grep for a POST handler under `api/console/sessions` must
// find nothing.
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound } from '@/lib/console/auth'
import { logConsoleAudit } from '@/lib/console/audit'
import { getSessions, isConsoleConfigured, ConsoleUpstreamError } from '@/lib/console/client'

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
      argv: extra,
    })

  if (!isConsoleConfigured()) {
    await audit('ERROR', { reason: 'not_configured' })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  try {
    const sessions = await getSessions()
    await audit('OK', { count: sessions.length })
    return NextResponse.json({ success: true, configured: true, sessions })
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
