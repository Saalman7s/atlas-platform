// GET /api/console/sessions/:station/:short/file?path=<urlencoded> — card SMO-M29/3B.
// Proxy for the session-console file endpoint (card SMO-M29/3A adds that side).
// Streams the response body unchanged so the browser downloads/previews the file
// without buffering a potentially large payload in the panel process.
//
// Security posture: identical to the transcript route beside it —
//   • same gate / scope check
//   • same `isValidStation` / `isValidShortId` double-validation
//   • `path` query param is forwarded URL-encoded to the upstream; session-
//     console's own path-guard (`lib/path-guard.js`) is the second gate that
//     pins the value inside the job directory.  This panel route never reads
//     or interprets the path locally.
//   • audit log on every request (OK / DENY / ERROR).
import { NextRequest, NextResponse } from 'next/server'
import { getConsoleGate, consoleNotFound, assertInstanceInScope, defaultInstanceKey } from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { fetchConsoleFile, isValidStation, isValidShortId, ConsoleUpstreamError } from '@/lib/console/client'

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
      verb: 'FILE_DOWNLOAD',
      result,
      argv: { scope: gate.scope.kind, ...extra },
    })

  if (!isValidStation(station) || !isValidShortId(short)) {
    await audit('DENY', { reason: 'invalid_params' })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  const filePath = req.nextUrl.searchParams.get('path')
  if (!filePath || !filePath.trim()) {
    await audit('DENY', { reason: 'missing_path' })
    return NextResponse.json({ success: false, error: 'مسیر فایل الزامی است' }, { status: 400 })
  }

  const requestedInstance = req.nextUrl.searchParams.get('instance')?.trim()
  const instanceKey =
    requestedInstance || (gate.scope.kind === 'own' ? gate.scope.instance : defaultInstanceKey())
  if (!assertInstanceInScope(gate, instanceKey)) {
    await audit('ERROR', { reason: 'instance_out_of_scope', instance: instanceKey })
    return consoleNotFound()
  }
  const instance = getConsoleInstance(instanceKey)
  if (!instance || !instance.token) {
    await audit('ERROR', { reason: 'not_configured', instance: instanceKey })
    return NextResponse.json({ success: false, error: 'کنسول تنظیم نشده است' })
  }

  try {
    const upstream = await fetchConsoleFile(instance, station, short, filePath)

    if (!upstream.ok) {
      const status = upstream.status
      await audit('ERROR', { reason: 'upstream_error', status, path: filePath })
      // Forward the upstream status so the client knows whether the file is missing (404)
      // vs. forbidden (403) vs. a server fault (500).
      return new NextResponse(null, { status })
    }

    await audit('OK', { path: filePath, instance: instanceKey })

    // Forward the content headers the browser needs to display or download the file.
    const headers = new Headers()
    const contentType = upstream.headers.get('content-type')
    if (contentType) headers.set('content-type', contentType)
    const contentLength = upstream.headers.get('content-length')
    if (contentLength) headers.set('content-length', contentLength)
    const contentDisposition = upstream.headers.get('content-disposition')
    if (contentDisposition) headers.set('content-disposition', contentDisposition)

    // Stream the body directly — avoids buffering a large file in this process.
    return new NextResponse(upstream.body, { status: 200, headers })
  } catch (error) {
    await audit('ERROR', { message: error instanceof Error ? error.message : String(error) })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست' }, { status: 502 })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 500 })
  }
}
