// app/api/meetings/[id]/pipeline — card 7: advances a Meeting through the
// post-upload pipeline (`TRANSCRIBING → EXTRACTING → REVIEW`/`FAILED`).
// The review UI (card 8) polls this; every call is safe to repeat — a
// meeting already in `REVIEW`/`APPROVED`/`FAILED` just gets its current
// status echoed back, never re-extracted (`pipeline.ts`'s own guarantee).
//
// Same access gate as every other `app/api/meetings/[id]/**` route
// (`access.ts`) — not visible to this caller ⇒ 404, same reasoning as
// `[id]/route.ts`: a 403 here would itself confirm the meeting exists.
import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { advanceMeeting } from '@/lib/meetings/pipeline'

export const dynamic = 'force-dynamic'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  const result = await advanceMeeting(access.meeting.id)
  if (!result) {
    // Existed a moment ago (the access check just loaded it) but is gone
    // now — a concurrent delete, not this caller's fault. Same shape as
    // "never visible" rather than a 5xx.
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }
  return NextResponse.json({ status: result.status, reason: result.reason })
}
