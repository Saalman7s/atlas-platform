// lib/meetings/access.ts — the one gate every `app/api/meetings/**` route
// goes through before touching a specific meeting. §۵ ("دسترسی"): only the
// meeting's attendees (by `membershipId`, not external guests), its
// secretary, its creator, or a workspace OWNER may see or act on it.
// Everyone else gets exactly the same `not_found` a nonexistent id would —
// a 403 here would itself leak that the meeting exists, same reasoning as
// `lib/ai/authz.ts`'s `getConversationAccess`, which this file mirrors.
//
// No `server-only` import here on purpose: this module never reads cookies
// or env itself — callers (route handlers) resolve the session via
// `currentUser()` and pass the plain fields in, which also keeps this file
// importable by the check script (`__checks__/live.check.ts`) without any
// Next request context.
import { db, WorkspaceRole, type Meeting, type MeetingAttendee } from '@/lib/db'

export interface MeetingAccessUser {
  id: string
  workspaceId?: string | null
  membershipId?: string | null
  role?: string | null
}

export type MeetingWithAttendees = Meeting & { attendees: MeetingAttendee[] }

export type MeetingAccess =
  | { kind: 'not_found' }
  | { kind: 'granted'; meeting: MeetingWithAttendees }

/**
 * Loads a meeting scoped to the caller's own workspace and checks §۵'s
 * access list. A meeting in a DIFFERENT workspace is `not_found` even for
 * that OTHER workspace's OWNER — `workspaceId` always comes from the
 * caller's session, never from the id alone.
 */
export async function getMeetingAccess(meetingId: string, user: MeetingAccessUser): Promise<MeetingAccess> {
  if (!user.workspaceId) return { kind: 'not_found' }

  const meeting = await db.meeting.findFirst({
    where: { id: meetingId, workspaceId: user.workspaceId },
    include: { attendees: true },
  })
  if (!meeting) return { kind: 'not_found' }

  if (user.role === WorkspaceRole.OWNER) return { kind: 'granted', meeting }
  if (user.membershipId && meeting.secretaryMembershipId === user.membershipId) return { kind: 'granted', meeting }
  if (user.membershipId && meeting.createdByMembershipId === user.membershipId) return { kind: 'granted', meeting }
  if (user.membershipId && meeting.attendees.some((a) => a.membershipId === user.membershipId)) {
    return { kind: 'granted', meeting }
  }

  return { kind: 'not_found' }
}
