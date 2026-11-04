// POST /api/console/sessions/:station/:short/upload — card SMO-M29/4.
// Proxy for the session-console upload endpoint (card SMO-M29/4 adds that side).
// Streams the binary body unchanged so a large file is never buffered in this
// process.
//
// Security posture: identical to the actions/message route beside it —
//   • CSRF origin check
//   • console gate (must be authenticated with a valid device)
//   • CSRF nonce (one-time, consumed per-request)
//   • unlock-token of class `write` (cookie `console_unlock`)
//   • resign token for the target instance (each instance has its own secret)
//   • audit log on every request (OK / DENY / ERROR)
//
// Body streaming: the raw body is forwarded as a Readable stream to the
// upstream; `content-type` and `content-length` (if present) are forwarded
// verbatim.  `x-file-name` carries the encoded filename (the caller sets it to
// `encodeURIComponent(file.name)`).  The upstream sanitises it; we do NOT
// interpret it here.

import { NextRequest, NextResponse } from 'next/server'
import {
  getConsoleGate,
  consoleNotFound,
  isAllowedOrigin,
  consumeConsoleNonce,
  CONSOLE_NONCE_HEADER,
  verifyUnlockToken,
  UNLOCK_COOKIE,
  resignUnlockTokenFor,
  assertInstanceInScope,
  defaultInstanceKey,
} from '@/lib/console/auth'
import { getConsoleInstance } from '@/lib/console/instances'
import { logConsoleAudit } from '@/lib/console/audit'
import { isValidStation, isValidShortId, ConsoleUpstreamError } from '@/lib/console/client'

export const dynamic = 'force-dynamic'

function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ station: string; short: string }> },
) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ success: false, error: 'origin نامعتبر' }, { status: 403 })
  }

  const gate = await getConsoleGate(req)
  if (!gate.ok) return consoleNotFound()

  const nonce = req.headers.get(CONSOLE_NONCE_HEADER)
  if (!consumeConsoleNonce(nonce, gate.user.id)) {
    return NextResponse.json({ success: false, error: 'nonce نامعتبر' }, { status: 403 })
  }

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
      verb: 'FILE_UPLOAD',
      result,
      argv: { scope: gate.scope.kind, ...extra },
    })

  if (!isValidStation(station) || !isValidShortId(short)) {
    await audit('DENY', { reason: 'invalid_params' })
    return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
  }

  // 🔴 Upload is a write verb — requires class `write` unlock token.
  const unlockToken = req.cookies.get(UNLOCK_COOKIE)?.value ?? null
  const unlock = verifyUnlockToken(unlockToken, gate.user.id, 'write')
  if (!unlock) {
    await audit('DENY', { reason: 'no_unlock' })
    return NextResponse.json(
      { success: false, error: 'قفل نوشتن باز نیست. مجوز را تمدید کنید.', requiresUnlock: true },
      { status: 401 },
    )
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

  // Re-sign the unlock token with this instance's own secret — identical to
  // what `consoleWriteFetch` in `_lib.ts` does for JSON write verbs.
  const resignedToken = resignUnlockTokenFor(unlockToken as string, instance.token) ?? (unlockToken as string)

  // Forward the binary body to session-console, streaming (never buffered).
  const fileName = req.headers.get('x-file-name') ?? 'file'
  const contentType = req.headers.get('content-type') ?? 'application/octet-stream'
  const contentLength = req.headers.get('content-length')

  const upstreamHeaders: HeadersInit = {
    authorization: `Bearer ${instance.token}`,
    'x-console-unlock': resignedToken,
    'x-file-name': fileName,
    'content-type': contentType,
  }
  if (contentLength) upstreamHeaders['content-length'] = contentLength

  try {
    const upstream = await fetch(
      `${instance.baseUrl}/sessions/${station}/${short}/upload`,
      {
        method: 'POST',
        headers: upstreamHeaders,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        body: req.body as any,
        // undici/Node 18+ requires this for streaming request bodies
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ...(({ duplex: 'half' }) as any),
        cache: 'no-store',
      },
    )

    if (!upstream.ok) {
      const data = (await upstream.json().catch(() => null)) as { error?: string } | null
      const code = data?.error ?? 'upstream_error'
      await audit('ERROR', { reason: code, status: upstream.status })
      if (upstream.status === 413) {
        return NextResponse.json({ success: false, error: 'حجم فایل از ۵۰ مگابایت بیشتر است.' }, { status: 413 })
      }
      if (upstream.status === 429) {
        return NextResponse.json({ success: false, error: 'محدودیت نرخ: کمی بعد دوباره امتحان کنید.' }, { status: 429 })
      }
      return NextResponse.json({ success: false, error: 'خطا در آپلود فایل.' }, { status: upstream.status })
    }

    const result = (await upstream.json().catch(() => null)) as { path?: string; name?: string; size?: number } | null
    if (!result?.path) {
      await audit('ERROR', { reason: 'bad_upstream_response' })
      return NextResponse.json({ success: false, error: 'پاسخ کنسول نامعتبر است.' }, { status: 502 })
    }

    await audit('OK', { fileName, instance: instanceKey })
    return NextResponse.json({ success: true, path: result.path, name: result.name, size: result.size })
  } catch (error) {
    await audit('ERROR', { message: error instanceof Error ? error.message : String(error) })
    if (error instanceof ConsoleUpstreamError) {
      return NextResponse.json({ success: false, error: 'کنسول در دسترس نیست.' }, { status: 502 })
    }
    return NextResponse.json({ success: false, error: 'خطای غیرمنتظره' }, { status: 500 })
  }
}
