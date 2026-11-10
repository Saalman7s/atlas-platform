// lib/meetings/suggestions.ts — the user-facing half of `MeetingSuggestion`:
// the viewer's own "پرسیدم"/"رد" action on an AI-produced row (`PATCH`
// state → `USED`/`DISMISSED`) and their own dictated "یادداشت من" (`POST`
// → `MY_NOTE`). Row *creation* for `QUESTION`/`NOTE`/`TERM` is
// `live-assist.ts`'s job, not this file's — this file never creates those
// kinds, only transitions their state.
import { db, MeetingSuggestionKind, MeetingSuggestionState, type MeetingSuggestion } from '@/lib/db'
import type { MeetingApiErrorCode } from './errors'

const NOTE_TEXT_MAX = 2000

export type SuggestionResult<T> = { ok: true; value: T } | { ok: false; error: MeetingApiErrorCode; message?: string }

/**
 * A viewer's own dictated note. Stored as `MY_NOTE`/`state: USED`
 * immediately — unlike an AI `QUESTION`/`NOTE`, there is no pending action
 * for the viewer to take on their own note (no "پرسیدم"/"رد" makes sense
 * for something they just wrote themselves), so it never sits in the
 * default `SHOWN` state waiting for one. `DISMISSED` is still reachable
 * through `updateSuggestionState` below if the UI wants a "remove my note"
 * affordance later.
 */
export async function createMyNote(
  meetingId: string,
  input: { text: unknown; atMs: unknown },
): Promise<SuggestionResult<MeetingSuggestion>> {
  const text = typeof input.text === 'string' ? input.text.trim().slice(0, NOTE_TEXT_MAX) : ''
  if (!text) return { ok: false, error: 'bad_request', message: 'متن یادداشت الزامی است.' }

  const atMs = typeof input.atMs === 'number' && Number.isFinite(input.atMs) && input.atMs >= 0 ? Math.round(input.atMs) : 0

  const suggestion = await db.meetingSuggestion.create({
    data: { meetingId, kind: MeetingSuggestionKind.MY_NOTE, text, atMs, state: MeetingSuggestionState.USED },
  })
  return { ok: true, value: suggestion }
}

/** `PATCH` — the only two states a client may ever request directly;
 * `SHOWN` is an initial-insert-only value (`live-assist.ts`'s own
 * `db.meetingSuggestion.create` calls), never something this route lets a
 * caller set back to. */
export function isSettableSuggestionState(value: unknown): value is 'USED' | 'DISMISSED' {
  return value === MeetingSuggestionState.USED || value === MeetingSuggestionState.DISMISSED
}

export async function updateSuggestionState(
  meetingId: string,
  suggestionId: string,
  state: 'USED' | 'DISMISSED',
): Promise<SuggestionResult<MeetingSuggestion>> {
  const existing = await db.meetingSuggestion.findFirst({ where: { id: suggestionId, meetingId } })
  if (!existing) return { ok: false, error: 'not_found' }

  const suggestion = await db.meetingSuggestion.update({
    where: { id: suggestionId },
    data: { state },
  })
  return { ok: true, value: suggestion }
}

/** Reconnect/poll path for `GET .../live/suggestions?after=<iso>` —
 * everything created strictly after `after` (or everything, on first
 * load), newest last so the client can just append to its list. */
export async function listSuggestionsAfter(meetingId: string, after: Date | null): Promise<MeetingSuggestion[]> {
  return db.meetingSuggestion.findMany({
    where: { meetingId, ...(after ? { createdAt: { gt: after } } : {}) },
    orderBy: { createdAt: 'asc' },
  })
}
