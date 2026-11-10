// app/api/voice/transcribe — card ۱۹'s route, moved here by SMO-M49 card 3
// so it's the one canonical voice-transcription endpoint for any panel
// input, not just the chat composer. `/api/chat/transcribe` re-exports this
// file's handlers unchanged, so the chat composer (card ۲۰) keeps working
// at its old URL. `proxy.ts` (Next 16's renamed middleware.ts) already
// returns 401 for any `/api/*` request with no session before this file
// ever runs; `currentUser()` below is defence in depth and the source of
// `workspaceId`/`membershipId`/`role`.
//
// Order, exactly as the card specifies: session → workspace → access
// (OWNER, or ≥1 active StaffAiAccess grant) → service configured → one
// in-flight per user → Content-Length precheck → read body → recount real
// bytes → magic-byte sniff → archive → transcribe → sidecar (even on
// error). Every rejection is `{ error, status, message }` with a Persian
// `message` — card ۲۰ shows it verbatim.
import { NextRequest, NextResponse } from 'next/server'
import { WorkspaceRole } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { getActiveStationGrants } from '@/lib/ai/staff-access'
import { voiceApiError } from '@/lib/voice/errors'
import { sniffAudio } from '@/lib/voice/sniff'
import { isVoiceConfigured, voiceBucket, voiceMaxBytes, voiceMaxSeconds, voiceRetentionDays } from '@/lib/voice/config'
import { tryAcquire, release } from '@/lib/voice/in-flight'
import { TranscriberError, transcribe } from '@/lib/voice/transcriber-client'
import { buildAudioKey, putAudio, putTranscriptSidecar, sha256Hex } from '@/lib/voice/archive'

export const dynamic = 'force-dynamic'

async function hasVoiceAccess(user: NonNullable<Awaited<ReturnType<typeof currentUser>>>): Promise<boolean> {
  if (user.role === WorkspaceRole.OWNER) return true
  if (!user.membershipId) return false
  const grants = await getActiveStationGrants(user.membershipId)
  return grants.length >= 1
}

export async function GET() {
  const user = await currentUser()
  let enabled = isVoiceConfigured()
  if (enabled) {
    if (!user?.id || !user.workspaceId) {
      enabled = false
    } else if (!(await hasVoiceAccess(user))) {
      enabled = false
    }
  }
  return NextResponse.json({
    enabled,
    maxBytes: voiceMaxBytes(),
    maxSeconds: voiceMaxSeconds(),
    retentionDays: voiceRetentionDays(),
  })
}

export async function POST(req: NextRequest) {
  const user = await currentUser()
  if (!user?.id) {
    return NextResponse.json(voiceApiError('voice_not_allowed', 401, 'نشست شما منقضی شده است.'), { status: 401 })
  }
  if (!user.workspaceId) {
    return NextResponse.json(voiceApiError('no_workspace', 400), { status: 400 })
  }
  if (!(await hasVoiceAccess(user))) {
    return NextResponse.json(voiceApiError('voice_not_allowed', 403), { status: 403 })
  }
  if (!isVoiceConfigured()) {
    return NextResponse.json(voiceApiError('voice_not_configured', 503), { status: 503 })
  }

  if (!tryAcquire(user.id)) {
    return NextResponse.json(voiceApiError('in_flight', 429), { status: 429 })
  }

  try {
    const maxBytes = voiceMaxBytes()

    // Content-Length precheck — reject before ever reading the body, same
    // shape as the card's own "before reading" rule. Absent/lying
    // Content-Length (chunked transfer, a misbehaving client) is not
    // trusted alone — the real byte count is rechecked below once the
    // multipart body is actually parsed.
    const contentLength = Number(req.headers.get('content-length') || 0)
    if (contentLength > maxBytes) {
      return NextResponse.json(voiceApiError('payload_too_large', 413), { status: 413 })
    }

    let form: FormData
    try {
      form = await req.formData()
    } catch {
      return NextResponse.json(voiceApiError('bad_request', 400, 'بدنهٔ درخواست خوانده نشد.'), { status: 400 })
    }
    const file = form.get('audio')
    if (!(file instanceof File)) {
      return NextResponse.json(voiceApiError('bad_request', 400, 'فایل صوتی یافت نشد.'), { status: 400 })
    }

    // Recount after reading — the real defence; Content-Length above is
    // only a fast path to avoid paying for a parse we already know is
    // oversized.
    if (file.size > maxBytes) {
      return NextResponse.json(voiceApiError('payload_too_large', 413), { status: 413 })
    }

    const clientDurationMsRaw = form.get('clientDurationMs')
    const clientDurationMs =
      typeof clientDurationMsRaw === 'string' && Number.isFinite(Number(clientDurationMsRaw))
        ? Number(clientDurationMsRaw)
        : undefined

    const bytes = Buffer.from(await file.arrayBuffer())

    // Magic-byte sniff BEFORE any storage or service call — card's 🔴 rule.
    const sniffed = sniffAudio(bytes)
    if (!sniffed) {
      return NextResponse.json(voiceApiError('not_audio', 415), { status: 415 })
    }

    const sha256 = sha256Hex(bytes)
    const audioKey = buildAudioKey(user.workspaceId, sniffed.ext)
    const uploadedAt = new Date().toISOString()

    const audioStored = await putAudio(audioKey, bytes, {
      userId: user.id,
      workspaceId: user.workspaceId,
      sha256,
      sizeBytes: bytes.length,
      mime: sniffed.mime,
      uploadedAt,
      clientDurationMs,
    })
    if (!audioStored.stored) {
      console.error(`[voice/transcribe] archive write failed for a new upload: ${audioStored.error}`)
    }

    let result: Awaited<ReturnType<typeof transcribe>> | null = null
    let transcribeError: TranscriberError | null = null
    try {
      result = await transcribe(bytes, { ext: sniffed.ext, signal: req.signal })
    } catch (err) {
      transcribeError = err instanceof TranscriberError ? err : new TranscriberError('upstream_error', 502, 'خطای ناشناخته.')
    }

    // Sidecar is written on success AND on a transcription error — card's
    // own reason: "the point is re-running other models later". `model` in
    // the error case falls back to whatever the caller asked for (none,
    // today — the route never lets the client pick), so default to the
    // service's own default name for the sidecar key.
    const sidecarModel = result?.model || 'fa-turbo'
    const sidecarStored = await putTranscriptSidecar({
      audioKey,
      sha256,
      userId: user.id,
      workspaceId: user.workspaceId,
      model: sidecarModel,
      text: result?.text ?? '',
      durationMs: result?.durationMs ?? null,
      processingMs: result?.processingMs ?? null,
      segments: result?.segments ?? [],
      status: result ? 'ok' : 'error',
      error: transcribeError?.message,
      createdAt: new Date().toISOString(),
    })
    if (!sidecarStored.stored) {
      console.error(`[voice/transcribe] sidecar write failed for ${audioKey}: ${sidecarStored.error}`)
    }

    if (transcribeError) {
      const code = transcribeError.code as Parameters<typeof voiceApiError>[0]
      const known = [
        'model_unavailable',
        'busy',
        'timeout',
        'decode_failed',
        'payload_too_large',
        'insufficient_memory',
      ].includes(code)
      return NextResponse.json(
        voiceApiError(known ? code : 'upstream_error', transcribeError.status, transcribeError.message),
        { status: transcribeError.status },
      )
    }

    return NextResponse.json({
      text: result!.text,
      model: result!.model,
      durationMs: result!.durationMs,
      bucket: voiceBucket(),
      audioKey,
      stored: audioStored.stored,
    })
  } finally {
    release(user.id)
  }
}
