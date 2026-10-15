// GET /api/console/sessions/:station/:short/transcript?tail=N — card ۲۸.
// "N پیام آخر گفتگو" button in the UI. Read-only passthrough to
// session-console (card ۲۷); no POST anywhere in this directory.
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound } from '@/lib/console/auth'
import { logConsoleAudit } from '@/lib/console/audit'
import {
  getTranscript,
  isConsoleConfigured,
  isValidStation,
  isValidShortId,
  ConsoleUpstreamError,
} from '@/lib/console/client'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ station: string; short: string }> },
) {
  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const { station, short } = await params
  const ip = clientIp(req)
  const ua = req.headers.get('user-agent')

  const audit = (result: 'OK' | 'DENY' | 'ERROR', extra?: Record<string, unknown>) =>
    logConsoleAudit({
      actorUserId: gate.user.id,
      actorIp: ip,
      userAgent: ua,
      station,
      sessionShortId: short,
      verb: 'TRANSCRIPT_TAIL',
      result,
      argv: extra,
    })

  if (!isValidStation(station) || !isValidShortId(short)) {
    await audit('DENY', { reason: 'invalid_params' })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  if (!isConsoleConfigured()) {
    await audit('ERROR', { reason: 'not_configured' })
    return NextResponse.json({ success: false, error: 'کنسول تنظیم نشده است' })
  }

  const tailParam = req.nextUrl.searchParams.get('tail')
  const tail = tailParam && Number.isFinite(Number(tailParam)) ? Number(tailParam) : 20

  try {
    const messages = await getTranscript(station, short, tail)
    await audit('OK', { tail, count: messages.length })
    return NextResponse.json({ success: true, messages })
  } catch (error) {
    await audit('ERROR', { message: error instanceof Error ? error.message : String(error) })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' })
  }
}
