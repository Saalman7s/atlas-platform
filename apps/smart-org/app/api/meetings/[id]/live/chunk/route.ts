// app/api/meetings/[id]/live/chunk?seq=N — the §۲.۲ hot path: raw PCM
// s16le mono 16kHz body ⇒ proxied to the transcriber service, stored as
// `MeetingLiveSegment` rows, live-assist notified. Order, same shape as
// `app/api/voice/transcribe/route.ts`'s own "before reading" discipline:
// session → workspace → access (→ 404) → status === LIVE → configured →
// `seq` query param → Content-Length precheck → read body → recount real
// bytes → `storeLiveChunk`.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { MeetingStatus } from '@/lib/db'
import { meetingApiError, meetingApiErrorFromLiveTranscriber } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { isLiveTranscriptionConfigured, liveChunkMaxBytes } from '@/lib/meetings/config'
import { LiveTranscriberError } from '@/lib/meetings/live-client'
import { storeLiveChunk } from '@/lib/meetings/live-chunk'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }
  if (access.meeting.status !== MeetingStatus.LIVE) {
    return NextResponse.json(meetingApiError('not_live', 409), { status: 409 })
  }
  if (!isLiveTranscriptionConfigured()) {
    return NextResponse.json(meetingApiError('live_not_configured', 503), { status: 503 })
  }

  const seqRaw = req.nextUrl.searchParams.get('seq')
  const seq = seqRaw === null ? NaN : Number(seqRaw)
  if (!Number.isInteger(seq) || seq < 0) {
    return NextResponse.json(meetingApiError('bad_request', 400, 'پارامتر seq نامعتبر است.'), { status: 400 })
  }

  const maxBytes = liveChunkMaxBytes()
  const contentLength = Number(req.headers.get('content-length') || 0)
  if (contentLength > maxBytes) {
    return NextResponse.json(meetingApiError('bad_request', 413, 'حجم تکه‌ی صوتی بیش از حد است.'), { status: 413 })
  }

  let arrayBuffer: ArrayBuffer
  try {
    arrayBuffer = await req.arrayBuffer()
  } catch {
    return NextResponse.json(meetingApiError('bad_request', 400, 'بدنهٔ درخواست خوانده نشد.'), { status: 400 })
  }
  if (arrayBuffer.byteLength === 0) {
    return NextResponse.json(meetingApiError('bad_request', 400, 'تکه‌ی صوتی خالی است.'), { status: 400 })
  }
  // Recount after reading — the real defence; Content-Length above is only
  // a fast path to avoid paying for a read we already know is oversized.
  if (arrayBuffer.byteLength > maxBytes) {
    return NextResponse.json(meetingApiError('bad_request', 413, 'حجم تکه‌ی صوتی بیش از حد است.'), { status: 413 })
  }

  try {
    const result = await storeLiveChunk(access.meeting, seq, Buffer.from(arrayBuffer))
    return NextResponse.json({ segments: result.segments, lagMs: result.lagMs, skipped: result.skipped })
  } catch (error) {
    if (error instanceof LiveTranscriberError) {
      const mapped = meetingApiErrorFromLiveTranscriber(error)
      return NextResponse.json(mapped, { status: mapped.status })
    }
    throw error
  }
}
