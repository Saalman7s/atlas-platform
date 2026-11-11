// Serialisable shapes specific to the review UI (card 8a). Kept in `[id]/`
// and not merged into `../_types.ts` so this card's paths stay independent
// from the parallel workers on card 8b (transcript/notes tabs) and card 10
// (retention). The parent `_types.ts` owns the live-loop shapes; this file
// owns the post-processing shapes.
//
// String-literal unions shadow the Prisma enums for the same reason as
// `../_types.ts`: these objects also arrive as JSON from the API routes, and
// keeping `@/lib/db` out of the client bundle requires the enums never be
// used as values in a client component.

export type MeetingItemKindValue = 'DECISION' | 'TASK' | 'QUESTION'

export type MeetingItemStateValue = 'PROPOSED' | 'EDITED' | 'REJECTED' | 'APPROVED' | 'PUSHED'

export type AiRouteValue = 'CLAUDE' | 'OLLAMA' | string

/** A single attendee resolved with their Membership display fields. */
export interface AttendeeRow {
  attendeeId: string
  membershipId: string | null
  fullName: string
  jobTitle: string | null
  /** true if the person is an external guest (no Membership) */
  external: boolean
}

/** One `MeetingItem` row as sent to the client. */
export interface MeetingItemRow {
  id: string
  meetingId: string
  kind: MeetingItemKindValue
  text: string
  quote: string
  /** milliseconds from meeting start */
  quoteTs: number
  assigneeMembershipId: string | null
  targetValue: string | null
  unit: string | null
  /** ISO date string */
  dueDate: string | null
  expectedOutput: string | null
  state: MeetingItemStateValue
  erpTaskName: string | null
}

/** Extended detail used only on the review page — adds the fields the live
 * view never needed: `summary`, `llmRoute`, and the resolved attendee list.
 * Card 8b added `audioDeletedAt`, `transcriptKey`, `partCount` for the
 * transcript player and audio lifetime check. */
export interface ReviewMeetingDetail {
  id: string
  kind: 'MEETING' | 'CLASS_TEACH' | 'CLASS_LEARN'
  title: string
  status: string
  audioSource: 'MIC' | 'TAB' | 'UPLOAD'
  confidential: boolean
  /** ISO */
  startsAt: string
  /** ISO */
  endedAt: string | null
  durationSec: number | null
  agenda: string | null
  summary: string | null
  llmRoute: AiRouteValue | null
  attendees: AttendeeRow[]
  /** ISO — set when audio was removed after the 30-day retention window
   * (card 10). Null means audio is still present in MinIO. */
  audioDeletedAt: string | null
  /** MinIO key of the second-pass `transcript.json`; null until transcription
   * is done. Used by the transcript tab to know whether a full transcript is
   * available vs. only live segments. */
  transcriptKey: string | null
  /** Number of 60-second archive parts. Used by the player to auto-advance
   * to the next part when the current one ends. */
  partCount: number
}

// ── Card 8b types ────────────────────────────────────────────────────────────

/** One segment of the full transcript, as returned by
 * `GET /api/meetings/[id]/audio/transcript`. Shape mirrors
 * `TranscriptSegment` in `lib/meetings/extract.ts` and
 * `SegmentRow` in `../_types.ts` so the transcript column can reuse the
 * same `formatClock` helper. */
export interface TranscriptSegmentRow {
  startMs: number
  endMs: number
  text: string
}

/** Response from `GET /api/meetings/[id]/audio/transcript`. */
export interface TranscriptApiResponse {
  segments: TranscriptSegmentRow[]
  /** true when the data came from `MeetingLiveSegment` rows (second-pass
   * `transcript.json` was not yet available). The transcript tab shows a
   * warning banner in this case. */
  isLiveOnly: boolean
}

/** Response from `GET /api/meetings/[id]/audio?part=N`. */
export interface AudioPartResponse {
  url: string
  partIndex: number
}

/** A vocabulary term stored as a `MeetingSuggestion` with kind TERM.
 * Passed from page.tsx to `ReviewNotes` for the class notes tab. */
export interface VocabTermRow {
  id: string
  term: string
  /** Short meaning / definition. */
  detail: string | null
  /** Milliseconds from meeting start — mirrors `MeetingSuggestion.atMs`. */
  atMs: number
}

/** Patch body the client sends to `PATCH /api/meetings/[id]/items/[itemId]`. */
export interface MeetingItemPatch {
  text?: string
  assigneeMembershipId?: string | null
  dueDate?: string | null
  targetValue?: string | null
  unit?: string | null
  expectedOutput?: string | null
  state?: 'EDITED' | 'REJECTED'
}
