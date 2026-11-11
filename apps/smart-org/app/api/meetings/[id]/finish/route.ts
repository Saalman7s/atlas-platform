// app/api/meetings/[id]/finish — SMO-M49 card 6: the one place that turns
// "all the audio is in MinIO" into a running second-pass job. Called by
// the live UI right after `live/stop`, and by the whole-file flow right
// after its own presigned PUT lands.
//
// Idempotent by status, same discipline `lib/meetings/pipeline.ts` already
// uses for its own state machine: a status this route does not recognise
// as "ready to start" is echoed back unchanged (200, not an error) rather
// than rejected — a double-click on "پایان", or a retried `finish` after
// the first call already moved the meeting to `TRANSCRIBING`, must never
// start a second job for the same audio.
import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { db, MeetingAudioSource, MeetingStatus } from '@/lib/db'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { startTranscriptJob, TranscriptJobError } from '@/lib/meetings/transcript-job'

export const dynamic = 'force-dynamic'

/** A meeting with no live stream to stop (`audioSource: 'UPLOAD'`) can
 * still be sitting in `LIVE` — nothing in this app ever moves it to
 * `UPLOADED` for that source, since `live/stop` is never called. Every
 * OTHER source must have gone through `live/stop` first (⇒ `UPLOADED`)
 * — finishing a still-`LIVE` mic/tab meeting here would start a job
 * against an archive that is still being written. */
function readyToStart(meeting: { status: string; audioSource: string }): boolean {
  if (meeting.status === MeetingStatus.UPLOADED) return true
  return meeting.status === MeetingStatus.LIVE && meeting.audioSource === MeetingAudioSource.UPLOAD
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  const meeting = access.meeting
  if (!readyToStart(meeting)) {
    // Already TRANSCRIBING/EXTRACTING/REVIEW/APPROVED/FAILED, or still
    // genuinely LIVE for a mic/tab meeting — nothing to start, nothing
    // wrong either.
    return NextResponse.json({ status: meeting.status })
  }

  try {
    await startTranscriptJob(meeting.id)
  } catch (error) {
    if (error instanceof TranscriptJobError && error.code === 'jobs_unavailable') {
      // Old transcriber deployment without card 6's `/jobs` route — leave
      // the meeting exactly as it was (`UPLOADED`/`LIVE`+`UPLOAD`), tell
      // the caller clearly, never crash. A later retry (once the service
      // is redeployed) just calls `finish` again.
      return NextResponse.json({ status: meeting.status, message: error.message })
    }
    if (error instanceof TranscriptJobError) {
      console.error(`[api/meetings/${meeting.id}/finish] startTranscriptJob failed`, error)
      return NextResponse.json(meetingApiError('upstream_error', error.status, error.message), { status: error.status })
    }
    throw error
  }

  const updated = await db.meeting.update({
    where: { id: meeting.id },
    data: { status: MeetingStatus.TRANSCRIBING },
  })
  return NextResponse.json({ status: updated.status })
}
