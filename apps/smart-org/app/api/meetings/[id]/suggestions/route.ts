// app/api/meetings/[id]/suggestions — POST a viewer's own dictated note
// (`MeetingSuggestionKind.MY_NOTE`, §۲ "یادداشت من"). Listing suggestions
// lives at `live/suggestions` (the polling read path); this file is the
// one write path besides the PATCH in `[sid]/route.ts`.
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { createMyNote } from '@/lib/meetings/suggestions'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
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

  const result = await createMyNote(access.meeting.id, { text: b.text, atMs: b.atMs })
  if (!result.ok) {
    return NextResponse.json(meetingApiError(result.error, 422, result.message), { status: 422 })
  }
  return NextResponse.json({ suggestion: result.value }, { status: 201 })
}
