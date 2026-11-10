// The one place Prisma rows become the `_types.ts` DTOs the client holds.
// Imported ONLY by the two server components (`page.tsx`, `[id]/page.tsx`)
// — never by a `'use client'` file, which is why the type imports here are
// `import type` (erased at build) and the enums are never used as values.
//
// Keeping the mapping in one file is what lets `_types.ts` use plain
// string-literal unions: if the schema ever grows a `MeetingKind`, the
// cast below is the single spot that stops compiling.
import type {
  Meeting,
  MeetingLiveSegment,
  MeetingSuggestion,
} from '@/lib/db'
import type {
  MeetingAudioSourceValue,
  MeetingDetail,
  MeetingKindValue,
  MeetingRow,
  MeetingStatusValue,
  SegmentRow,
  SuggestionKindValue,
  SuggestionRow,
  SuggestionStateValue,
} from './_types'

export function toMeetingRow(meeting: Meeting): MeetingRow {
  return {
    id: meeting.id,
    kind: meeting.kind as MeetingKindValue,
    title: meeting.title,
    status: meeting.status as MeetingStatusValue,
    audioSource: meeting.audioSource as MeetingAudioSourceValue,
    confidential: meeting.confidential,
    startsAt: meeting.startsAt.toISOString(),
    endedAt: meeting.endedAt ? meeting.endedAt.toISOString() : null,
    durationSec: meeting.durationSec,
  }
}

export function toMeetingDetail(meeting: Meeting): MeetingDetail {
  return { ...toMeetingRow(meeting), agenda: meeting.agenda }
}

export function toSegmentRow(segment: MeetingLiveSegment): SegmentRow {
  return {
    id: segment.id,
    seq: segment.seq,
    startMs: segment.startMs,
    endMs: segment.endMs,
    text: segment.text,
    gap: segment.gap,
  }
}

export function toSuggestionRow(suggestion: MeetingSuggestion): SuggestionRow {
  return {
    id: suggestion.id,
    kind: suggestion.kind as SuggestionKindValue,
    text: suggestion.text,
    detail: suggestion.detail,
    atMs: suggestion.atMs,
    state: suggestion.state as SuggestionStateValue,
    createdAt: suggestion.createdAt.toISOString(),
  }
}
