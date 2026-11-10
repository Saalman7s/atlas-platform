// lib/meetings/meetings.ts — the Meeting row's own lifecycle: create (with
// §۵'s consent gate and §۲.۱'s attendee validation), list what the caller
// may see, and the small state transition `live/stop` needs. Per-meeting
// READ access for a single id is `access.ts`'s `getMeetingAccess` — this
// file does not repeat that gate, it only builds the LIST version of the
// same rule (every row a `getMeetingAccess` call on it would grant) and the
// mutations specific to creating/ending a meeting.
import { db, WorkspaceRole, MeetingAudioSource, MeetingKind, MeetingStatus, type Meeting, type MeetingAttendee } from '@/lib/db'
import type { MeetingApiErrorCode } from './errors'
import type { MeetingAccessUser, MeetingWithAttendees } from './access'

const TITLE_MIN = 2
const TITLE_MAX = 200
const AGENDA_MAX = 10_000
const EXTERNAL_NAME_MAX = 120

export interface CreateMeetingAttendeeInput {
  membershipId?: string
  externalName?: string
}

export interface CreateMeetingInput {
  workspaceId: string
  createdByMembershipId: string
  kind: unknown
  title: unknown
  agenda?: unknown
  audioSource: unknown
  confidential: unknown
  /** The "حاضران از ضبط آگاه شدند" checkbox — §۵, الزامی. Not a `Boolean`
   * default here on purpose: a missing/falsy value must fail closed with
   * `consent_required`, never silently default to `true`. */
  consent: unknown
  secretaryMembershipId?: unknown
  erpProject?: unknown
  attendees: unknown
}

export type CreateMeetingResult =
  | { ok: true; meeting: MeetingWithAttendees }
  | { ok: false; error: MeetingApiErrorCode; message?: string }

function fail(error: MeetingApiErrorCode, message?: string): CreateMeetingResult {
  return { ok: false, error, message }
}

function optionalTrimmed(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : null
}

/** Normalises the raw attendee array: exactly one of `membershipId`/
 * `externalName` per entry, membership ids deduped, every membership id
 * verified against `workspaceId` (never trusted as "this id is in my
 * workspace" just because the client sent it). */
async function resolveAttendees(
  raw: unknown,
  workspaceId: string,
): Promise<{ ok: true; attendees: CreateMeetingAttendeeInput[] } | { ok: false; message: string }> {
  if (!Array.isArray(raw)) return { ok: true, attendees: [] }

  const membershipIds = new Set<string>()
  const externalNames: string[] = []
  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) {
      return { ok: false, message: 'فهرست حاضران نامعتبر است.' }
    }
    const e = entry as Record<string, unknown>
    const membershipId = typeof e.membershipId === 'string' ? e.membershipId.trim() : ''
    const externalName = optionalTrimmed(e.externalName, EXTERNAL_NAME_MAX) ?? ''
    if (membershipId && externalName) {
      return { ok: false, message: 'هر حاضر یا عضو است یا مهمان بیرونی، نه هر دو.' }
    }
    if (membershipId) {
      membershipIds.add(membershipId)
    } else if (externalName) {
      externalNames.push(externalName)
    }
    // an entry with neither field is silently dropped — an empty row from
    // the UI's own attendee picker, not a malformed request.
  }

  if (membershipIds.size > 0) {
    const found = await db.membership.findMany({
      where: { id: { in: Array.from(membershipIds) }, workspaceId },
      select: { id: true },
    })
    if (found.length !== membershipIds.size) {
      return { ok: false, message: 'یکی از حاضران عضو این محیط کاری نیست.' }
    }
  }

  return {
    ok: true,
    attendees: [
      ...Array.from(membershipIds).map((membershipId) => ({ membershipId })),
      ...externalNames.map((externalName) => ({ externalName })),
    ],
  }
}

/**
 * Creates a `LIVE` meeting. `audioPrefix` needs the row's own id, so this
 * is a create-then-update (schema's `audioPrefix` is a required column, not
 * nullable) rather than two separate writes an observer could see the gap
 * between — the update always follows the create in the same call, and a
 * failure between them just leaves an `audioPrefix: ''` row an operator can
 * spot and re-run, never a half-created Meeting visible to other code
 * (nothing reads `audioPrefix` before `live/start`/`live/chunk`, both of
 * which only run after this function has already returned).
 */
export async function createMeeting(input: CreateMeetingInput): Promise<CreateMeetingResult> {
  if (input.consent !== true) return fail('consent_required')

  const title = optionalTrimmed(input.title, TITLE_MAX)
  if (!title || title.length < TITLE_MIN) {
    return fail('bad_request', 'عنوان جلسه الزامی است (حداقل ۲ نویسه).')
  }

  const kind = (Object.values(MeetingKind) as string[]).includes(input.kind as string)
    ? (input.kind as MeetingKind)
    : MeetingKind.MEETING
  const audioSource = (Object.values(MeetingAudioSource) as string[]).includes(input.audioSource as string)
    ? (input.audioSource as MeetingAudioSource)
    : MeetingAudioSource.MIC
  const confidential = input.confidential === true
  const agenda = optionalTrimmed(input.agenda, AGENDA_MAX)
  const erpProject = optionalTrimmed(input.erpProject, 200)

  let secretaryMembershipId = input.createdByMembershipId
  if (typeof input.secretaryMembershipId === 'string' && input.secretaryMembershipId.trim()) {
    const candidate = input.secretaryMembershipId.trim()
    const secretary = await db.membership.findFirst({
      where: { id: candidate, workspaceId: input.workspaceId },
      select: { id: true },
    })
    if (!secretary) return fail('bad_request', 'دبیر انتخاب‌شده عضو این محیط کاری نیست.')
    secretaryMembershipId = candidate
  }

  const attendeesResult = await resolveAttendees(input.attendees, input.workspaceId)
  if (!attendeesResult.ok) return fail('bad_request', attendeesResult.message)

  const meeting = await db.meeting.create({
    data: {
      workspaceId: input.workspaceId,
      kind,
      title,
      agenda,
      audioSource,
      createdByMembershipId: input.createdByMembershipId,
      secretaryMembershipId,
      erpProject,
      confidential,
      consentAt: new Date(),
      audioPrefix: '',
      attendees: { create: attendeesResult.attendees },
    },
    include: { attendees: true },
  })

  const updated = await db.meeting.update({
    where: { id: meeting.id },
    data: { audioPrefix: `smart-org-meetings/${meeting.id}/` },
    include: { attendees: true },
  })

  return { ok: true, meeting: updated }
}

/** Every row a `getMeetingAccess` call on it would independently grant —
 * the list-page equivalent of that same §۵ rule, built as one query
 * instead of N. An `OWNER` sees the whole workspace (matching
 * `getMeetingAccess`'s own `role === OWNER` short-circuit); everyone else
 * sees only meetings where they are the secretary, the creator, or a
 * `membershipId` attendee. */
export async function listVisibleMeetings(user: MeetingAccessUser): Promise<Meeting[]> {
  if (!user.workspaceId) return []

  if (user.role === WorkspaceRole.OWNER) {
    return db.meeting.findMany({ where: { workspaceId: user.workspaceId }, orderBy: { startsAt: 'desc' } })
  }

  if (!user.membershipId) return []

  return db.meeting.findMany({
    where: {
      workspaceId: user.workspaceId,
      OR: [
        { secretaryMembershipId: user.membershipId },
        { createdByMembershipId: user.membershipId },
        { attendees: { some: { membershipId: user.membershipId } } },
      ],
    },
    orderBy: { startsAt: 'desc' },
  })
}

/** `live/stop` — ends the recording side of the meeting (service session
 * and live-assist cadence are closed by the ROUTE before calling this,
 * since both live outside this module: `live-session.ts`/`live-assist.ts`).
 * Idempotent: stopping an already-`UPLOADED` meeting just rewrites the same
 * `endedAt`-ish fields, never errors. */
export async function markMeetingUploaded(meetingId: string): Promise<Meeting> {
  return db.meeting.update({
    where: { id: meetingId },
    data: { status: MeetingStatus.UPLOADED, endedAt: new Date() },
  })
}

export type { MeetingAttendee }
