// app/api/meetings/[id]/suggestions/[sid] — PATCH a suggestion's state to
// `USED` ("پرسیدم"/acted-on) or `DISMISSED` ("رد"). A `sid` that doesn't
// belong to this `meetingId` is 404, same as the meeting-level gate — never
// leaks whether a suggestion id exists elsewhere.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { isSettableSuggestionState, updateSuggestionState } from '@/lib/meetings/suggestions'

export const dynamic = 'force-dynamic'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; sid: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id, sid } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(meetingApiError('bad_request', 400, 'بدنهٔ درخواست خوانده نشد.'), { status: 400 })
  }
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>
  if (!isSettableSuggestionState(b.state)) {
    return NextResponse.json(meetingApiError('bad_request', 400, 'state باید USED یا DISMISSED باشد.'), { status: 400 })
  }

  const result = await updateSuggestionState(access.meeting.id, sid, b.state)
  if (!result.ok) {
    return NextResponse.json(meetingApiError('not_found', 404, 'این پیشنهاد پیدا نشد.'), { status: 404 })
  }
  return NextResponse.json({ suggestion: result.value })
}
