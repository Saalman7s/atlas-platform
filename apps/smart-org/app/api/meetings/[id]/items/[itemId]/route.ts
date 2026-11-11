// PATCH /api/meetings/[id]/items/[itemId] — update a MeetingItem.
//
// Allowed fields: text, assigneeMembershipId, dueDate, targetValue, unit,
// expectedOutput, state ∈ {EDITED, REJECTED}. APPROVED/PUSHED items are
// read-only (card 9 owns that transition); a PATCH on them returns 409.
//
// Access: same `getMeetingAccess` gate as the other routes in this tree.
// Secretary and OWNER may edit all items; a plain attendee may read but
// not modify (the GET above is open to all granted readers; writes are
// restricted to secretary/owner per §۵, same as other state-mutating
// operations in this feature).
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { currentUser } from '@/lib/current-user'
import { db, MeetingItemState, WorkspaceRole } from '@/lib/db'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'

export const dynamic = 'force-dynamic'

const PatchSchema = z.object({
  text: z.string().min(1).max(2000).optional(),
  assigneeMembershipId: z.string().nullable().optional(),
  /** ISO date string — stored as `DateTime` in DB */
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
  targetValue: z.string().max(200).nullable().optional(),
  unit: z.string().max(100).nullable().optional(),
  expectedOutput: z.string().max(2000).nullable().optional(),
  state: z.enum(['EDITED', 'REJECTED']).optional(),
})

type Params = { params: Promise<{ id: string; itemId: string }> }

export async function PATCH(req: Request, { params }: Params) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id, itemId } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  // Write-access check: only secretary or workspace OWNER may mutate items.
  const canWrite =
    user.role === WorkspaceRole.OWNER ||
    (user.membershipId != null &&
      access.meeting.secretaryMembershipId === user.membershipId)
  if (!canWrite) {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  // Parse and validate the request body.
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(meetingApiError('bad_request', 400), { status: 400 })
  }

  const parsed = PatchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      meetingApiError('bad_request', 400, parsed.error.issues[0]?.message ?? 'درخواست نامعتبر'),
      { status: 400 },
    )
  }

  // Load the item — verify it belongs to this meeting.
  const item = await db.meetingItem.findFirst({
    where: { id: itemId, meetingId: access.meeting.id },
  })
  if (!item) {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  // Guard: APPROVED/PUSHED items are owned by card 9 — block writes here.
  if (item.state === MeetingItemState.APPROVED || item.state === MeetingItemState.PUSHED) {
    return NextResponse.json(
      meetingApiError('bad_request', 409, 'این ردیف تأیید یا ارسال‌شده است و فقط‌خواندنی است.'),
      { status: 409 },
    )
  }

  const data = parsed.data

  // If only `state` changes, honour it without touching other fields.
  // If `text` also changes alongside `state`, the state is overridden to
  // EDITED (editing the text is itself an edit, regardless of what `state`
  // the caller sent).
  const resolvedState =
    data.text !== undefined && data.text !== item.text
      ? MeetingItemState.EDITED
      : data.state !== undefined
        ? (data.state as MeetingItemState)
        : undefined

  const updated = await db.meetingItem.update({
    where: { id: itemId },
    data: {
      ...(data.text !== undefined ? { text: data.text } : {}),
      ...(data.assigneeMembershipId !== undefined
        ? { assigneeMembershipId: data.assigneeMembershipId }
        : {}),
      ...(data.dueDate !== undefined
        ? { dueDate: data.dueDate ? new Date(data.dueDate) : null }
        : {}),
      ...(data.targetValue !== undefined ? { targetValue: data.targetValue } : {}),
      ...(data.unit !== undefined ? { unit: data.unit } : {}),
      ...(data.expectedOutput !== undefined ? { expectedOutput: data.expectedOutput } : {}),
      ...(resolvedState !== undefined ? { state: resolvedState } : {}),
    },
  })

  return NextResponse.json({ item: updated })
}
