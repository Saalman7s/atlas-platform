// Serialisers for the review page — card 8a + 8b. Mirroring `../_serialize.ts`
// pattern: Prisma types in, plain `_review-types.ts` DTOs out. Only imported
// by the server component `page.tsx` and the API routes, never by a
// `'use client'` file, so `import type` from `@/lib/db` is fine here.
//
// Card 8b additions: `audioDeletedAt`, `transcriptKey`, `partCount` in
// `toReviewMeetingDetail`; `toVocabTermRow` for TERM suggestions.
import type { Meeting, MeetingAttendee, MeetingItem, MeetingSuggestion } from '@/lib/db'
import type { AttendeeRow, MeetingItemRow, ReviewMeetingDetail, VocabTermRow } from './_review-types'

/** Prisma's `Meeting & { attendees: (MeetingAttendee & { membership: … | null })[] }` */
export type MeetingWithResolvedAttendees = Meeting & {
  attendees: (MeetingAttendee & {
    membership: { id: string; jobTitle: string | null; user: { fullName: string } } | null
  })[]
}

export function toAttendeeRow(
  a: MeetingAttendee & {
    membership: { id: string; jobTitle: string | null; user: { fullName: string } } | null
  },
): AttendeeRow {
  if (a.membership) {
    return {
      attendeeId: a.id,
      membershipId: a.membership.id,
      fullName: a.membership.user.fullName,
      jobTitle: a.membership.jobTitle,
      external: false,
    }
  }
  return {
    attendeeId: a.id,
    membershipId: null,
    fullName: a.externalName ?? 'مهمان',
    jobTitle: null,
    external: true,
  }
}

export function toMeetingItemRow(item: MeetingItem): MeetingItemRow {
  return {
    id: item.id,
    meetingId: item.meetingId,
    kind: item.kind as MeetingItemRow['kind'],
    text: item.text,
    quote: item.quote,
    quoteTs: item.quoteTs,
    assigneeMembershipId: item.assigneeMembershipId,
    targetValue: item.targetValue,
    unit: item.unit,
    dueDate: item.dueDate ? item.dueDate.toISOString() : null,
    expectedOutput: item.expectedOutput,
    state: item.state as MeetingItemRow['state'],
    erpTaskName: item.erpTaskName,
  }
}

export function toReviewMeetingDetail(meeting: MeetingWithResolvedAttendees): ReviewMeetingDetail {
  return {
    id: meeting.id,
    kind: meeting.kind as ReviewMeetingDetail['kind'],
    title: meeting.title,
    status: meeting.status,
    audioSource: meeting.audioSource as ReviewMeetingDetail['audioSource'],
    confidential: meeting.confidential,
    startsAt: meeting.startsAt.toISOString(),
    endedAt: meeting.endedAt ? meeting.endedAt.toISOString() : null,
    durationSec: meeting.durationSec,
    agenda: meeting.agenda,
    summary: meeting.summary,
    llmRoute: meeting.llmRoute ?? null,
    attendees: meeting.attendees.map(toAttendeeRow),
    // Card 8b additions
    audioDeletedAt: meeting.audioDeletedAt ? meeting.audioDeletedAt.toISOString() : null,
    transcriptKey: meeting.transcriptKey ?? null,
    partCount: meeting.partCount ?? 0,
  }
}

/** Serialises a `MeetingSuggestion` with kind TERM for the notes tab. */
export function toVocabTermRow(s: MeetingSuggestion): VocabTermRow {
  return {
    id: s.id,
    term: s.text,
    detail: s.detail,
    atMs: s.atMs,
  }
}
