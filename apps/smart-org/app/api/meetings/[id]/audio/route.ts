// app/api/meetings/[id]/audio — card 8b: short-lived presigned GET URL for one
// 60-second archive part. The browser uses this URL to feed an <audio> element
// directly; audio bytes never pass through this Next.js server.
//
// ?part=N (0-based) ⇒ presigned GET for `<meetingId>/part-NNNN.webm`.
// 410 when `Meeting.audioDeletedAt` is set — audio was removed by card 10.
// 404 for access failures (§5 of PLAN.md: 403 would leak meeting existence).
//
// Presign lifetime: 5 minutes — just long enough for one browser session to
// play through the part. Short deliberately: audio is confidential and a
// leaked URL should expire quickly. 15-minute browser sessions are covered
// because the client re-fetches a fresh URL for each part just before playing.
//
// Same S3 setup (3-line local copy) as `lib/meetings/storage.ts`'s own
// header explains: "a few duplicated lines is cheaper than a cross-card
// dependency". Same bucket env-var convention.
import { NextRequest, NextResponse } from 'next/server'
import { S3Service } from '@atlas/s3'
import { currentUser } from '@/lib/current-user'
import { meetingApiError } from '@/lib/meetings/errors'
import { getMeetingAccess } from '@/lib/meetings/access'

export const dynamic = 'force-dynamic'

const MEETINGS_BUCKET = process.env.SMART_ORG_MEETINGS_BUCKET || 'smart-org-meetings'
/** Short-lived: enough to start playing; client re-fetches for each part. */
const PRESIGN_EXPIRY_SECONDS = 5 * 60

function pad4(n: number): string {
  return String(n).padStart(4, '0')
}

/** `<meetingId>/part-NNNN.webm` — matches the shape `lib/meetings/storage.ts`
 * `partKey()` builds and the transcriber's `PART_KEY_RE` expects. */
function partKey(meetingId: string, index: number): string {
  return `${meetingId}/part-${pad4(index)}.webm`
}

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

/** Maximum part index accepted. 60s × 10000 = ~167 hours — far beyond any
 * real meeting but bounded to prevent key-minting abuse. */
const MAX_PART_INDEX = 9999

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser()
  if (!user?.id) return NextResponse.json(meetingApiError('auth_required', 401), { status: 401 })

  const { id } = await params
  const access = await getMeetingAccess(id, user)
  if (access.kind === 'not_found') {
    return NextResponse.json(meetingApiError('not_found', 404), { status: 404 })
  }

  const meeting = access.meeting

  // 410 — audio deleted (card 10 retention window)
  if (meeting.audioDeletedAt) {
    return NextResponse.json(
      { error: 'audio_deleted', status: 410, message: 'صوت این جلسه پس از ۳۰ روز حذف شده است.' },
      { status: 410 },
    )
  }

  // Parse and validate ?part=N
  const partParam = req.nextUrl.searchParams.get('part')
  if (partParam === null) {
    return NextResponse.json(meetingApiError('bad_request', 400), { status: 400 })
  }
  const partIndex = Number(partParam)
  if (!Number.isInteger(partIndex) || partIndex < 0 || partIndex > MAX_PART_INDEX) {
    return NextResponse.json(meetingApiError('bad_request', 400), { status: 400 })
  }

  try {
    const key = partKey(id, partIndex)
    const url = await s3().getPresignedUrl({
      bucket: MEETINGS_BUCKET,
      fileName: key,
      expirySeconds: PRESIGN_EXPIRY_SECONDS,
    })
    return NextResponse.json({ url, partIndex })
  } catch (err) {
    console.error('[api/meetings/audio] presign failed', err)
    return NextResponse.json(meetingApiError('upstream_error', 502), { status: 502 })
  }
}
