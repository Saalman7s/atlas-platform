// GET /api/console/roles — card ۵۶ (read-only). Straight pass-through of
// session-console's EXC-owned role registry (card ۵۴, `EXC-ROLES-BRIEF.md`)
// for the panel's "new" button (card ۵۷). This directory defines no write
// verb, anywhere — the pack's acceptance test for `POST /api/console/roles`
// must find Next's own 404/405, never a handler here.
//
// 🔴 No step-up, no CSRF nonce check, no Origin allow-list: the two helpers
// that gate console WRITE verbs (unlock-token verification and one-time-
// nonce consumption — see `lib/console/auth`) are deliberately never
// imported or called in this file. Those guard `wake`/`successor` (card
// ۵۷ — picking a role spends them); a read of the registry spends
// nothing and needs none of them. Not an omission.
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound } from '@/lib/console/auth'
import { logConsoleAudit } from '@/lib/console/audit'
import { getRoles, isConsoleConfigured, ConsoleUpstreamError } from '@/lib/console/client'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function GET(req: NextRequest) {
  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')

  // Same rule as `sessions/route.ts`: every console request, reads too,
  // writes one audit row — logged after the gate so a denied request
  // (handled above) never reaches here with no user to attribute it to.
  const audit = (result: 'OK' | 'ERROR', extra?: Record<string, unknown>) =>
    logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      verb: 'ROLES_LIST',
      result,
      argv: extra,
    })

  if (!isConsoleConfigured()) {
    await audit('ERROR', { reason: 'not_configured' })
    return NextResponse.json({ success: false, configured: false, error: 'کنسول تنظیم نشده است' })
  }

  try {
    const { roles, skipped } = await getRoles()
    await audit('OK', { count: roles.length, skipped })
    return NextResponse.json({ success: true, configured: true, roles, skipped })
  } catch (error) {
    await audit('ERROR', { message: error instanceof Error ? error.message : String(error) })
    if (error instanceof ConsoleUpstreamError) {
      if (error.status === 503) {
        // session-console's own `roles_unavailable` (card ۵۴): the registry
        // file itself is missing/malformed — distinct from "کنسول در
        // دسترس نیست" so the panel can tell "ندیدنی" از "نیامده" apart.
        return NextResponse.json(
          { success: false, configured: true, error: 'فهرست نقش‌های سازمان هنوز آماده نیست' },
          { status: 503 },
        )
      }
      return NextResponse.json({ success: false, configured: true, error: 'کنسول در دسترس نیست' }, { status: 200 })
    }
    return NextResponse.json({ success: false, configured: true, error: 'خطای غیرمنتظره' }, { status: 200 })
  }
}
