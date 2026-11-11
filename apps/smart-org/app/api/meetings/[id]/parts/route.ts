// app/api/meetings/[id]/parts — SMO-M49 card 6: hands out one presigned
// PUT for a single 60s archive part. `{ index }` is 0-based, from the
// browser's own `MediaRecorder` restart counter (`use-live-recorder.ts`);
// the actual bytes never pass through this app's server — the browser
// PUTs straight to MinIO with the URL this route returns.
//
// Allowed while `LIVE` (the normal case — parts stream in during the
// meeting) and still briefly after `live/stop` (`UPLOADED`): the archive
// `MediaRecorder`'s own restart boundary does not line up with the exact
// moment the "پایان" click reaches the server, so a tail part can still
// legitimately be in flight when the meeting has already moved to
// `UPLOADED`. Any later status (a second pass already running or done)
// means the archive is logically closed — a part showing up then is a
// stale retry from a very long outage, not a gap worth accepting.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { MeetingStatus } from '@/lib/db'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { presignPartUpload } from '@/lib/meetings/storage'

export const dynamic = 'force-dynamic'

const ACCEPTED_STATUSES = new Set<string>([MeetingStatus.LIVE, MeetingStatus.UPLOADED])
/** Generous but bounded — a runaway client sending `index: 999999999`
 * must not be allowed to mint an unbounded number of future presigned
 * keys; §۲'s own archive is one part per 60s, so even a multi-hour
 * meeting stays under four digits. */
const MAX_INDEX = 9999

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }
  if (!ACCEPTED_STATUSES.has(access.meeting.status)) {
    return NextResponse.json(
      meetingApiError('bad_request', 409, 'این جلسه دیگر در حال دریافت قطعه‌ی آرشیو نیست.'),
      { status: 409 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(meetingApiError('bad_request', 400, 'بدنهٔ درخواست خوانده نشد.'), { status: 400 })
  }
  const index = (body as { index?: unknown } | null)?.index
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index > MAX_INDEX) {
    return NextResponse.json(meetingApiError('bad_request', 400, 'شمارهٔ قطعه نامعتبر است.'), { status: 400 })
  }

  try {
    const { key, url } = await presignPartUpload(access.meeting.id, index)
    return NextResponse.json({ key, url })
  } catch (error) {
    console.error(`[api/meetings/${access.meeting.id}/parts] presign failed`, error)
    return NextResponse.json(
      meetingApiError('upstream_error', 502, 'آماده‌سازی بارگذاری قطعه‌ی آرشیو شکست خورد.'),
      { status: 502 },
    )
  }
}
