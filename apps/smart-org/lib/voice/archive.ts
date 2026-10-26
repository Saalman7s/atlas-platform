// lib/voice/archive.ts — card ۱۹'s MinIO archive. Every audio upload and
// every per-model transcript sidecar goes through here; nothing else in
// this app touches the `smart-org-voice` bucket.
//
// 🔴 Card's rule, called out by name: construct `S3Service` from EXPLICIT
// `SMART_ORG_S3_*` env, never the argless `createS3Service()` — that
// factory silently falls back to `minioadmin`/`localhost` the moment any
// one of its (differently-named, shared-across-apps) `S3_*` vars is
// missing (packages/core/s3/src/index.ts). A silent fallback here would
// mean "voice archive looks fine in dev" while actually writing to the
// wrong MinIO, or the wrong account, in a shared environment.
import crypto from 'node:crypto'
import { randomUUID } from 'node:crypto'
import { S3Service } from '@atlas/s3'
import { voiceBucket, voiceRetentionDays } from './config'

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`${name} is not set — the voice archive cannot start without it`)
  }
  return value
}

let cachedService: S3Service | null = null

function getService(): S3Service {
  if (cachedService) return cachedService
  cachedService = new S3Service({
    endPoint: requireEnv('SMART_ORG_S3_ENDPOINT'),
    port: process.env.SMART_ORG_S3_PORT ? Number(process.env.SMART_ORG_S3_PORT) : undefined,
    useSSL: process.env.SMART_ORG_S3_USE_SSL === 'true',
    accessKey: requireEnv('SMART_ORG_S3_ACCESS_KEY'),
    secretKey: requireEnv('SMART_ORG_S3_SECRET_KEY'),
    region: process.env.SMART_ORG_S3_REGION,
  })
  return cachedService
}

/** Card: "Once per process: ensureBucket + setBucketExpiration" — a module
 * -level flag, not a DB row or a file, is the right amount of persistence
 * for "did this process already do its one-time setup"; `setBucketExpiration`
 * is itself idempotent server-side (one fixed-ID rule), so re-running it on
 * every process restart is correct, not wasteful. */
let bucketReady: Promise<void> | null = null

function ensureBucketReady(): Promise<void> {
  if (!bucketReady) {
    bucketReady = getService().setBucketExpiration(voiceBucket(), voiceRetentionDays())
  }
  return bucketReady
}

export function sha256Hex(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex')
}

export interface AudioArchiveMeta {
  userId: string
  workspaceId: string
  sha256: string
  sizeBytes: number
  mime: string
  uploadedAt: string
  clientDurationMs?: number
}

/** `<workspaceId>/<yyyy-mm-dd>/<uuid>.<ext>` — card's own key shape.
 * Tenancy by prefix, the date segment is what makes the browsing/cleanup
 * story human-readable even though the 7-day expiry is enforced by MinIO
 * itself, not by this app walking the prefix. */
export function buildAudioKey(workspaceId: string, ext: string): string {
  const date = new Date().toISOString().slice(0, 10)
  return `${workspaceId}/${date}/${randomUUID()}.${ext}`
}

/** Uploads the raw audio bytes. Returns `{ stored: true }` on success or
 * `{ stored: false, error }` on any storage failure — card's own rule:
 * "Storage failure never blocks the transcript." Never throws. */
export async function putAudio(
  key: string,
  bytes: Buffer,
  meta: AudioArchiveMeta,
): Promise<{ stored: boolean; error?: string }> {
  try {
    await ensureBucketReady()
    await getService().upload({
      bucket: voiceBucket(),
      fileName: key,
      file: bytes,
      contentType: meta.mime,
      metadata: {
        'user-id': meta.userId,
        'workspace-id': meta.workspaceId,
        sha256: meta.sha256,
        'size-bytes': String(meta.sizeBytes),
        mime: meta.mime,
        'uploaded-at': meta.uploadedAt,
        'client-duration-ms': meta.clientDurationMs != null ? String(meta.clientDurationMs) : '',
      },
    })
    return { stored: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`[voice/archive] putAudio failed for ${key}: ${message}`)
    return { stored: false, error: message }
  }
}

export interface TranscriptSidecar {
  audioKey: string
  sha256: string
  userId: string
  workspaceId: string
  model: string
  text: string
  durationMs: number | null
  processingMs: number | null
  segments: unknown
  status: 'ok' | 'error'
  error?: string
  createdAt: string
}

/** `<audioKey>.<model>.json` — written on success AND on a transcription
 * error (card's own "the point is re-running other models later"): the
 * caller decides `status`, this function just writes whatever it's given.
 * Never throws, same "storage failure never blocks" rule as `putAudio`. */
export async function putTranscriptSidecar(
  sidecar: TranscriptSidecar,
): Promise<{ stored: boolean; error?: string }> {
  const key = `${sidecar.audioKey}.${sidecar.model}.json`
  try {
    await ensureBucketReady()
    await getService().upload({
      bucket: voiceBucket(),
      fileName: key,
      file: Buffer.from(JSON.stringify(sidecar)),
      contentType: 'application/json',
    })
    return { stored: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error(`[voice/archive] putTranscriptSidecar failed for ${key}: ${message}`)
    return { stored: false, error: message }
  }
}
