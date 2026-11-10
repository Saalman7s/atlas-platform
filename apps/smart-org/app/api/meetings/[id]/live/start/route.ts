// app/api/meetings/[id]/live/start — opens (or reuses) the transcriber
// service session for this meeting UP FRONT, so the browser's first real
// `live/chunk` call doesn't also pay for session/model startup latency.
// `live-session.ts`'s `ensureSession` is otherwise lazy (opened on the
// first chunk) — this route is purely a UX head start, not a requirement:
// a client that skips straight to `live/chunk` still works.
import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { MeetingStatus } from '@/lib/db'
import { meetingApiError, meetingApiErrorFromLiveTranscriber } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { isLiveTranscriptionConfigured } from '@/lib/meetings/config'
import { ensureSession } from '@/lib/meetings/live-session'
import { LiveTranscriberError } from '@/lib/meetings/live-client'

export const dynamic = 'force-dynamic'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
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

  try {
    const session = await ensureSession(access.meeting.id)
    return NextResponse.json({ model: session.model })
  } catch (error) {
    if (error instanceof LiveTranscriberError) {
      const mapped = meetingApiErrorFromLiveTranscriber(error)
      return NextResponse.json(mapped, { status: mapped.status })
    }
    throw error
  }
}
