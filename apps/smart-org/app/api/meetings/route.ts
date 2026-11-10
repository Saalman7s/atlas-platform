// app/api/meetings — create (POST, §۵ consent gate) and list (GET, every
// meeting the caller is allowed to see per `access.ts`'s rule) meetings.
// `proxy.ts` already returns 401 for any unauthenticated `/api/*` request;
// `currentUser()` below is defence in depth and the source of
// `workspaceId`/`membershipId`/`role` — never a client-supplied value.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { createMeeting, listVisibleMeetings } from '@/lib/meetings/meetings'

export const dynamic = 'force-dynamic'

export async function GET() {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })
  if (!user.workspaceId) return NextResponse.json(meetingApiError('no_workspace', 400), { status: 400 })

  const meetings = await listVisibleMeetings(user)
  return NextResponse.json({ meetings })
}

export async function POST(req: NextRequest) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })
  if (!user.workspaceId || !user.membershipId) {
    return NextResponse.json(meetingApiError('no_workspace', 400), { status: 400 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(meetingApiError('bad_request', 400, 'بدنهٔ درخواست خوانده نشد.'), { status: 400 })
  }
  const b = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>

  const result = await createMeeting({
    workspaceId: user.workspaceId,
    createdByMembershipId: user.membershipId,
    kind: b.kind,
    title: b.title,
    agenda: b.agenda,
    audioSource: b.audioSource,
    confidential: b.confidential,
    consent: b.consent,
    secretaryMembershipId: b.secretaryMembershipId,
    erpProject: b.erpProject,
    attendees: b.attendees,
  })

  if (!result.ok) {
    const status = result.error === 'consent_required' ? 400 : 422
    return NextResponse.json(meetingApiError(result.error, status, result.message), { status })
  }

  return NextResponse.json({ meeting: result.meeting }, { status: 201 })
}
