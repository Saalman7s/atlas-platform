// app/api/meetings/[id]/live/stop — ends the live side of a meeting: closes
// the transcriber service session (idempotent if already gone), resets
// live-assist's per-meeting cadence counters, and moves the row to
// `UPLOADED`/`endedAt`. Closing the service session happens even if the
// meeting was never actually `LIVE` by the time this is called (a client
// retry, a double-click) — `closeSession`'s own no-op-when-untracked
// guarantee makes that safe without this route needing its own idempotency
// check first.
import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { closeSession } from '@/lib/meetings/live-session'
import { resetCadence } from '@/lib/meetings/live-assist'
import { markMeetingUploaded } from '@/lib/meetings/meetings'

export const dynamic = 'force-dynamic'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  await closeSession(access.meeting.id)
  resetCadence(access.meeting.id)
  const meeting = await markMeetingUploaded(access.meeting.id)

  return NextResponse.json({ meeting })
}
