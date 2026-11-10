// app/api/meetings/[id]/live/suggestions — the browser's poll companion to
// `live/chunk` (§۲.۲: "هر ۱۰s همراه تکه‌ی بعد"): new `MeetingSuggestion`
// rows since `?after=<iso>`, and — documented here since the PACK row only
// says "if useful for reconnect" — new `MeetingLiveSegment` rows since
// `?afterSeq=<n>` for a client that reconnects (tab reload, network blip)
// and needs to backfill the transcript column without replaying every
// `live/chunk` response it already received before the reload.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { listSuggestionsAfter } from '@/lib/meetings/suggestions'
import { listSegmentsAfterSeq } from '@/lib/meetings/live-chunk'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  const afterRaw = req.nextUrl.searchParams.get('after')
  let after: Date | null = null
  if (afterRaw) {
    const parsed = new Date(afterRaw)
    if (Number.isNaN(parsed.getTime())) {
      return NextResponse.json(meetingApiError('bad_request', 400, 'پارامتر after نامعتبر است.'), { status: 400 })
    }
    after = parsed
  }

  const afterSeqRaw = req.nextUrl.searchParams.get('afterSeq')
  let segments: Awaited<ReturnType<typeof listSegmentsAfterSeq>> = []
  if (afterSeqRaw !== null) {
    const afterSeq = Number(afterSeqRaw)
    if (!Number.isInteger(afterSeq) || afterSeq < -1) {
      return NextResponse.json(meetingApiError('bad_request', 400, 'پارامتر afterSeq نامعتبر است.'), { status: 400 })
    }
    segments = await listSegmentsAfterSeq(access.meeting.id, afterSeq)
  }

  const suggestions = await listSuggestionsAfter(access.meeting.id, after)
  return NextResponse.json({ suggestions, segments })
}
