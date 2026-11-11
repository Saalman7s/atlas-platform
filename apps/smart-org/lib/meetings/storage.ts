// lib/meetings/storage.ts — SMO-M49 card 6's own MinIO surface for the
// panel side of the second pass: presigned PUT URLs for archive parts and
// whole-file uploads, plus the `Meeting.partCount` bump that goes with a
// part handout.
//
// Key shape is this card's own call, resolving the 🔴 pipeline.ts flags on
// `normalizeTranscriptKey`/the envelope assumption: keys here NEVER embed
// the bucket name (`<meetingId>/part-NNNN.webm`, `<meetingId>/transcript.json`
// via `services/transcriber`'s own job, not `<bucket>/<meetingId>/...`) —
// `Meeting.audioPrefix` (`smart-org-meetings/<id>/`, set by an earlier
// card) is NOT used here on purpose: passing that as the job's `prefix`
// while also passing the bucket name separately would double up the
// bucket segment inside the key, which is exactly the shape
// `pipeline.ts`'s `normalizeTranscriptKey` defends against. Keys built by
// this file never hit that path, so the stripping in `pipeline.ts` is a
// no-op for anything this card writes — left alone there since it is
// still the right guard against a future drift.
//
// Same `S3Service`/env-var convention `lib/meetings/pipeline.ts` already
// established for the SAME bucket (`SMART_ORG_S3_*`, `SMART_ORG_MEETINGS_BUCKET`)
// — a second, local 3-line copy rather than importing that card's own
// module, same reasoning `pipeline.ts`'s own header gives for not reusing
// `lib/voice/archive.ts`'s bucket helper: different lifecycle, different
// owner, a few duplicated lines is cheaper than a cross-card dependency.
import { S3Service } from '@atlas/s3'
import { db } from '@/lib/db'

export const MEETINGS_BUCKET = process.env.SMART_ORG_MEETINGS_BUCKET || 'smart-org-meetings'

/** Part uploads can be retried a long time after the live meeting ended
 * (browser was offline, IndexedDB queue drains hours later) — a short
 * presign would make a legitimate late retry fail with a confusing S3
 * signature-expired error instead of the panel's own, clear one. 6h
 * comfortably covers "phone was offline overnight" is NOT the goal; it
 * matches `services/transcriber`'s own `TRANSCRIBER_JOBS_MAX_WAIT_MS`
 * give-up window, which is the longest this app already waits on anything
 * meeting-shaped. */
const PART_PRESIGN_EXPIRY_SECONDS = 6 * 60 * 60

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`lib/meetings/storage: ${name} تنظیم نشده است.`)
  }
  return value
}

let cachedS3: S3Service | null = null
export function s3(): S3Service {
  if (cachedS3) return cachedS3
  cachedS3 = new S3Service({
    endPoint: requireEnv('SMART_ORG_S3_ENDPOINT'),
    port: process.env.SMART_ORG_S3_PORT ? Number(process.env.SMART_ORG_S3_PORT) : undefined,
    useSSL: process.env.SMART_ORG_S3_USE_SSL === 'true',
    accessKey: requireEnv('SMART_ORG_S3_ACCESS_KEY'),
    secretKey: requireEnv('SMART_ORG_S3_SECRET_KEY'),
    region: process.env.SMART_ORG_S3_REGION,
  })
  return cachedS3
}

export function pad4(n: number): string {
  return String(n).padStart(4, '0')
}

/** `<meetingId>/part-NNNN.webm` — the one key shape every reader of this
 * archive (the transcriber job's own `PART_KEY_RE`, a future download
 * link) agrees on. `index` is 0-based on the wire (matches the browser's
 * own `MediaRecorder` restart counter); the zero-padded number in the key
 * is what `services/transcriber/jobs.js` sorts on. */
export function partKey(meetingId: string, index: number): string {
  return `${meetingId}/part-${pad4(index)}.webm`
}

/** Letters/digits only, same guard `services/transcriber`'s own `ext=`
 * query param uses — the caller already sniffed the real container, this
 * is just a safe filename suffix, never trusted for anything else. */
function safeExt(ext: string): string {
  const cleaned = ext.toLowerCase().replace(/[^a-z0-9]/g, '')
  return cleaned || 'bin'
}

/** `<meetingId>/upload.<ext>` — the single whole-file case
 * (`audioSource: 'UPLOAD'`, or a late file handed in after a live meeting
 * some other way). One fixed name per meeting on purpose: a meeting is
 * uploaded exactly once, so there is no second part to collide with and
 * no reason to invent a timestamp suffix a future lookup would need to
 * rediscover. */
export function uploadKey(meetingId: string, ext: string): string {
  return `${meetingId}/upload.${safeExt(ext)}`
}

export interface PresignedUpload {
  key: string
  url: string
}

/** Hands out one archive part's presigned PUT and bumps
 * `Meeting.partCount` to at least `index + 1` in the same call —
 * optimistic (the actual browser PUT may still fail and retry later off
 * the IndexedDB queue, same presigned URL), but harmless: the
 * transcriber's own job discovers parts by LISTING the bucket, never by
 * trusting this counter, so a `partCount` that is briefly ahead of what
 * has really landed in MinIO is a display number only, never a
 * correctness issue for the second pass. */
export async function presignPartUpload(meetingId: string, index: number): Promise<PresignedUpload> {
  const key = partKey(meetingId, index)
  await s3().ensureBucket(MEETINGS_BUCKET)
  const url = await s3().getPresignedUploadUrl({
    bucket: MEETINGS_BUCKET,
    fileName: key,
    expirySeconds: PART_PRESIGN_EXPIRY_SECONDS,
  })
  await db.meeting.updateMany({
    where: { id: meetingId, partCount: { lt: index + 1 } },
    data: { partCount: index + 1 },
  })
  return { key, url }
}

/** Same presign, for the single-file `UPLOAD`/late-file case — no
 * `partCount` bump (that field means "archive parts", and a whole-file
 * upload has none). */
export async function presignWholeUpload(meetingId: string, ext: string): Promise<PresignedUpload> {
  const key = uploadKey(meetingId, ext)
  await s3().ensureBucket(MEETINGS_BUCKET)
  const url = await s3().getPresignedUploadUrl({
    bucket: MEETINGS_BUCKET,
    fileName: key,
    expirySeconds: PART_PRESIGN_EXPIRY_SECONDS,
  })
  return { key, url }
}

/** Presigned GET URL for downloading one archive part. Used by the playback
 * route to serve short-lived URLs to the browser for direct audio streaming. */
export async function presignPartDownload(
  meetingId: string,
  index: number,
  expirySeconds: number,
): Promise<string> {
  const key = partKey(meetingId, index)
  return await s3().getPresignedUrl({
    bucket: MEETINGS_BUCKET,
    fileName: key,
    expirySeconds,
  })
}

/** Download and decode a stored object as UTF-8 text. Used by the transcript
 * route to fetch transcript.json from MinIO. */
export async function readObjectText(key: string): Promise<string> {
  const stream = await s3().download(MEETINGS_BUCKET, key)
  const chunks: Buffer[] = []
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array))
  }
  const buf = Buffer.concat(chunks)
  return buf.toString('utf8')
}
