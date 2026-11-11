// GET /api/meetings/[id]/items — list MeetingItem rows for a meeting.
//
// Access: same gate as `app/api/meetings/[id]/route.ts` — `getMeetingAccess`
// returns `not_found` if the caller has no access to the meeting, so the
// item list never leaks that the meeting exists.
//
// §۲.۱: only REVIEW/APPROVED/FAILED meetings have items (LIVE/TRANSCRIBING/
// EXTRACTING meetings return an empty array — the caller decides whether to
// show a spinner or an empty state).
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'

export const dynamic = 'force-dynamic'

/** Optional kind filter: `?kind=TASK` or `?kind=DECISION,TASK`. */
const QuerySchema = z.object({
  kind: z.string().optional(),
})

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  const { searchParams } = new URL(req.url)
  const parsed = QuerySchema.safeParse(Object.fromEntries(searchParams.entries()))
  const kinds = parsed.success && parsed.data.kind
    ? (parsed.data.kind.split(',').map((k) => k.trim()).filter(Boolean) as string[])
    : undefined

  const items = await db.meetingItem.findMany({
    where: {
      meetingId: access.meeting.id,
      ...(kinds && kinds.length > 0 ? { kind: { in: kinds as never[] } } : {}),
    },
    orderBy: [{ quoteTs: 'asc' }, { createdAt: 'asc' }],
  })

  return NextResponse.json({ items })
}
