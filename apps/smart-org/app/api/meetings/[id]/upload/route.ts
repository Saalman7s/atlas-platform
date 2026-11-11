// app/api/meetings/[id]/upload — SMO-M49 card 6: presigned PUT for the
// single whole-file case (`audioSource: 'UPLOAD'`, or a secretary
// replacing a bad live recording with a cleaner file recorded some other
// way). Same shape as `../parts`: this route only mints the URL, the
// browser PUTs the bytes straight to MinIO, and the caller is expected
// to call `../finish` once that PUT succeeds — this route does not call
// it itself, so a client that presigns but never actually uploads never
// starts a second-pass job for audio that was never written.
import { NextRequest, NextResponse } from 'next/server'
import { MeetingStatus } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { presignWholeUpload } from '@/lib/meetings/storage'

export const dynamic = 'force-dynamic'

const ACCEPTED_STATUSES = new Set<string>([MeetingStatus.LIVE, MeetingStatus.UPLOADED])
/** Card's own list. Checked case-insensitively; the stored key keeps the
 * lower-cased form regardless of what the client sent. */
const ALLOWED_EXTS = new Set(['m4a', 'ogg', 'mp3', 'webm', 'wav'])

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
      meetingApiError('bad_request', 409, 'این جلسه دیگر آمادهٔ بارگذاری فایل نیست.'),
      { status: 409 },
    )
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(meetingApiError('bad_request', 400, 'بدنهٔ درخواست خوانده نشد.'), { status: 400 })
  }
  const ext = String((body as { ext?: unknown } | null)?.ext ?? '').toLowerCase()
  if (!ALLOWED_EXTS.has(ext)) {
    return NextResponse.json(
      meetingApiError('bad_request', 400, 'پسوند فایل باید یکی از m4a/ogg/mp3/webm/wav باشد.'),
      { status: 400 },
    )
  }

  try {
    const { key, url } = await presignWholeUpload(access.meeting.id, ext)
    return NextResponse.json({ key, url })
  } catch (error) {
    console.error(`[api/meetings/${access.meeting.id}/upload] presign failed`, error)
    return NextResponse.json(
      meetingApiError('upstream_error', 502, 'آماده‌سازی بارگذاری فایل شکست خورد.'),
      { status: 502 },
    )
  }
}
