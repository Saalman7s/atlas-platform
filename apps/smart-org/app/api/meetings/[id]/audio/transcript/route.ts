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
// Same S3 / bucket setup as `app/api/meetings/[id]/audio/route.ts`.
// Same access guard (`getMeetingAccess`) as all other meeting routes (§5
// PLAN.md — 404 not 403).
import { NextResponse } from 'next/server'
import { Readable } from 'stream'
import { S3Service } from '@atlas/s3'
import { db } from '@/lib/db'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'
import type { TranscriptApiResponse, TranscriptSegmentRow } from '@/app/dashboard/meetings/[id]/_review-types'

export const dynamic = 'force-dynamic'

const MEETINGS_BUCKET = process.env.SMART_ORG_MEETINGS_BUCKET || 'smart-org-meetings'

let cachedS3: S3Service | null = null
function s3(): S3Service {
  if (cachedS3) return cachedS3
  const ep = process.env.SMART_ORG_S3_ENDPOINT
  if (!ep) throw new Error('SMART_ORG_S3_ENDPOINT تنظیم نشده است.')
  cachedS3 = new S3Service({
    endPoint: ep,
    port: process.env.SMART_ORG_S3_PORT ? Number(process.env.SMART_ORG_S3_PORT) : undefined,
    useSSL: process.env.SMART_ORG_S3_USE_SSL === 'true',
    accessKey: process.env.SMART_ORG_S3_ACCESS_KEY ?? '',
    secretKey: process.env.SMART_ORG_S3_SECRET_KEY ?? '',
    region: process.env.SMART_ORG_S3_REGION,
  })
  return cachedS3
}

/** Same `normalizeTranscriptKey` logic as `lib/meetings/pipeline.ts` — strips
 * a leading bucket-name segment if someone accidentally stored the key with
 * the bucket prefix. */
function normalizeKey(raw: string): string {
  const bucket = MEETINGS_BUCKET
  if (raw.startsWith(`${bucket}/`)) return raw.slice(bucket.length + 1)
  return raw
}

async function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array))
  }
  return Buffer.concat(chunks)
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
      const stream = await s3().download(MEETINGS_BUCKET, key)
      const buf = await streamToBuffer(stream)
      const json = JSON.parse(buf.toString('utf8')) as unknown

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
