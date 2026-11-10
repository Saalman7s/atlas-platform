// Serialisable shapes the meetings UI passes from server components into
// client components, and that the live loop's own `fetch` calls get back.
//
// Why string-literal unions instead of the Prisma enums: every one of these
// objects also arrives from JSON (`/api/meetings/[id]/live/chunk`,
// `.../live/suggestions`), where `createdAt` is an ISO string and the enum
// is a plain string. Using one shape for both the server-rendered first
// paint and the polled updates means the client never holds two different
// representations of the same row — and it keeps `@/lib/db` (Prisma) out of
// the client bundle entirely. The unions are checked against the schema's
// enums by `_serialize.ts`, which is the only file that sees both.
export type MeetingKindValue = 'MEETING' | 'CLASS_TEACH' | 'CLASS_LEARN'

export type MeetingAudioSourceValue = 'MIC' | 'TAB' | 'UPLOAD'

export type MeetingStatusValue =
  | 'LIVE'
  | 'UPLOADED'
  | 'TRANSCRIBING'
  | 'EXTRACTING'
  | 'REVIEW'
  | 'APPROVED'
  | 'FAILED'

export type SuggestionKindValue = 'QUESTION' | 'NOTE' | 'TERM' | 'MY_NOTE'

export type SuggestionStateValue = 'SHOWN' | 'USED' | 'DISMISSED'

/** One row of the list page. */
export interface MeetingRow {
  id: string
  kind: MeetingKindValue
  title: string
  status: MeetingStatusValue
  audioSource: MeetingAudioSourceValue
  confidential: boolean
  /** ISO — rendered Jalali by `_strings.ts`'s `formatJalaliDateTime`. */
  startsAt: string
  endedAt: string | null
  durationSec: number | null
}

/** The live/review page's own meeting, with the fields only it needs. */
export interface MeetingDetail extends MeetingRow {
  agenda: string | null
}

export interface SegmentRow {
  id: string
  seq: number
  startMs: number
  endMs: number
  text: string
  /** Server-side gap (§۲.۲ lag skip) — or, with `local`, a chunk this
   * browser itself dropped to keep its upload queue bounded. */
  gap: boolean
  /** Client-only marker: this row was never stored server-side, so it has
   * no real `startMs`/`endMs` and must not be used for timestamps. */
  local?: boolean
}

export interface SuggestionRow {
  id: string
  kind: SuggestionKindValue
  text: string
  detail: string | null
  atMs: number
  state: SuggestionStateValue
  /** ISO — also the cursor the `?after=` poll uses. */
  createdAt: string
}

/** Workspace member option for the New Sheet's attendee picker. */
export interface MemberOption {
  membershipId: string
  fullName: string
  jobTitle: string | null
}

/** Shape of every `app/api/meetings/**` error body (`lib/meetings/errors.ts`). */
export interface MeetingApiErrorBody {
  error?: string
  status?: number
  message?: string
}
