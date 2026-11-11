// app/api/meetings/[id]/audio/transcript — card 8b: returns the full
// transcript for the review tab.
//
// Priority:
//  1. If `Meeting.transcriptKey` is set, download `transcript.json` from MinIO
//     and return `{ segments, isLiveOnly: false }`.
//  2. Otherwise fall back to `MeetingLiveSegment` rows (the first-pass live
//     text) and return `{ segments, isLiveOnly: true }`. The transcript tab
//     shows a warning banner in this case.
//
// Same access guard (`getMeetingAccess`) as all other meeting routes (§5
// PLAN.md — 404 not 403).
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import { MEETINGS_BUCKET, readObjectText } from '@/lib/meetings/storage'
import type { TranscriptApiResponse, TranscriptSegmentRow } from '@/app/dashboard/meetings/[id]/_review-types'

export const dynamic = 'force-dynamic'

/** Same `normalizeTranscriptKey` logic as `lib/meetings/pipeline.ts` — strips
 * a leading bucket-name segment if someone accidentally stored the key with
 * the bucket prefix. */
function normalizeKey(raw: string): string {
  const bucket = MEETINGS_BUCKET
  if (raw.startsWith(`${bucket}/`)) return raw.slice(bucket.length + 1)
  return raw
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  const meeting = access.meeting

  // ── Path 1: transcript.json from MinIO ────────────────────────────────────
  if (meeting.transcriptKey) {
    try {
      const key = normalizeKey(meeting.transcriptKey)
      const text = await readObjectText(key)
      const json = JSON.parse(text) as unknown

      // Tolerant parse — same shape as pipeline.ts uses
      if (
        json &&
        typeof json === 'object' &&
        'segments' in json &&
        Array.isArray((json as { segments: unknown }).segments)
      ) {
        const raw = (json as { segments: unknown[] }).segments
        const segments: TranscriptSegmentRow[] = raw
          .filter(
            (s): s is { startMs: number; endMs: number; text: string } =>
              s !== null &&
              typeof s === 'object' &&
              typeof (s as Record<string, unknown>).startMs === 'number' &&
              typeof (s as Record<string, unknown>).endMs === 'number' &&
              typeof (s as Record<string, unknown>).text === 'string',
          )
          .map((s) => ({ startMs: s.startMs, endMs: s.endMs, text: s.text }))

        const body: TranscriptApiResponse = { segments, isLiveOnly: false }
        return NextResponse.json(body)
      }
      console.warn('[api/transcript] transcript.json failed shape check, falling back to live segments')
    } catch (err) {
      console.warn('[api/transcript] could not load transcript.json, falling back to live segments', err)
    }
  }

  // ── Path 2: MeetingLiveSegment fallback ──────────────────────────────────
  const liveRows = await db.meetingLiveSegment.findMany({
    where: { meetingId: id, gap: false },
    orderBy: [{ seq: 'asc' }, { startMs: 'asc' }],
    select: { startMs: true, endMs: true, text: true },
  })

  const segments: TranscriptSegmentRow[] = liveRows.map((r) => ({
    startMs: r.startMs,
    endMs: r.endMs,
    text: r.text,
  }))

  const body: TranscriptApiResponse = { segments, isLiveOnly: true }
  return NextResponse.json(body)
}
