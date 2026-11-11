/**
 * scripts/meetings/retention.ts — 30-day meeting audio retention.
 *
 * Deletes all S3 objects under a meeting's `audioPrefix` EXCEPT transcript
 * files (`transcript.json`, `transcript.md`, `transcript.srt`), then marks
 * `audioDeletedAt` in the DB. Text and DB rows (MeetingLiveSegment, MeetingItem,
 * summary, transcriptKey) are never touched.
 *
 * Usage:
 *   cd apps/smart-org
 *   set -a && . ./.env.local; set +a
 *   ../../packages/core/database/node_modules/.bin/tsx scripts/meetings/retention.ts
 *   ../../packages/core/database/node_modules/.bin/tsx scripts/meetings/retention.ts --apply
 *   ../../packages/core/database/node_modules/.bin/tsx scripts/meetings/retention.ts --meeting <id>
 *   ../../packages/core/database/node_modules/.bin/tsx scripts/meetings/retention.ts --meeting <id> --apply
 *
 * Default: dry-run (reports meetings + object count, deletes nothing).
 * Pass `--apply` to actually delete and update DB.
 * Guard: NODE_ENV==='production' without `--apply` only reports (same as dry-run).
 *
 * Retention window: SMART_ORG_MEETINGS_AUDIO_RETENTION_DAYS env (default 30).
 */
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, MeetingStatus } from '@prisma/smart-org-client'
import { S3Service } from '@atlas/s3'

// ── CLI args ────────────────────────────────────────────────────────────────
const args = process.argv.slice(2)
const apply = args.includes('--apply')
const meetingIdx = args.indexOf('--meeting')
const meetingIdArg = meetingIdx !== -1 ? args[meetingIdx + 1] : undefined

// Guard: production without --apply behaves as dry-run
const dryRun = !apply

if (dryRun) {
  console.log('[retention] Dry-run mode — نه از S3 حذف می‌شود نه DB به‌روز می‌گردد. برای اجرای واقعی --apply بزنید.')
}

// ── Env validation ──────────────────────────────────────────────────────────
const dbUrl = process.env.SMART_ORG_DATABASE_URL
if (!dbUrl) {
  console.error('خطا: SMART_ORG_DATABASE_URL تنظیم نشده')
  process.exit(1)
}

function requireEnv(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`[retention] env ${name} تنظیم نشده است`)
  return v
}

const MEETINGS_BUCKET = process.env.SMART_ORG_MEETINGS_BUCKET || 'smart-org-meetings'

const RETENTION_DAYS = parseInt(
  process.env.SMART_ORG_MEETINGS_AUDIO_RETENTION_DAYS || '30',
  10,
)
if (isNaN(RETENTION_DAYS) || RETENTION_DAYS < 1) {
  console.error(`خطا: SMART_ORG_MEETINGS_AUDIO_RETENTION_DAYS نامعتبر: "${process.env.SMART_ORG_MEETINGS_AUDIO_RETENTION_DAYS}"`)
  process.exit(1)
}

// ── Prisma client ───────────────────────────────────────────────────────────
const adapter = new PrismaPg({ connectionString: dbUrl })
const db = new PrismaClient({ adapter })

// ── S3 client ───────────────────────────────────────────────────────────────
let cachedS3: S3Service | null = null
function s3(): S3Service {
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

// ── Constants ───────────────────────────────────────────────────────────────
/** Statuses that mean audio is still actively in use — skip these meetings. */
const SKIP_STATUSES = [
  MeetingStatus.LIVE,
  MeetingStatus.TRANSCRIBING,
  MeetingStatus.EXTRACTING,
] as const

/** These keys under audioPrefix must never be deleted. */
const TRANSCRIPT_SUFFIXES = ['transcript.json', 'transcript.md', 'transcript.srt']

function isTranscriptKey(key: string): boolean {
  return TRANSCRIPT_SUFFIXES.some((suffix) => key.endsWith(suffix))
}

// ── Main ────────────────────────────────────────────────────────────────────
async function main(): Promise<void> {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000)

  // Build where clause
  const where = {
    endedAt: { lt: cutoff },
    audioDeletedAt: null,
    status: { notIn: [...SKIP_STATUSES] },
    ...(meetingIdArg ? { id: meetingIdArg } : {}),
  }

  const meetings = await db.meeting.findMany({
    where,
    select: {
      id: true,
      title: true,
      endedAt: true,
      audioPrefix: true,
      partCount: true,
      status: true,
    },
    orderBy: { endedAt: 'asc' },
  })

  if (meetings.length === 0) {
    console.log('[retention] ۰ جلسه برای پردازش یافت نشد.')
    return
  }

  console.log(`[retention] ${meetings.length} جلسه یافت شد (تا ${cutoff.toISOString()}).`)
  console.log()

  let hadError = false

  for (const meeting of meetings) {
    // audioPrefix is `smart-org-meetings/<id>/` — the bucket name is embedded as a
    // path segment (see lib/meetings/meetings.ts). Strip it so we get the key
    // prefix within the bucket: `<id>/`.
    const bucketPrefix = MEETINGS_BUCKET + '/'
    const keyPrefix = meeting.audioPrefix.startsWith(bucketPrefix)
      ? meeting.audioPrefix.slice(bucketPrefix.length)
      : meeting.audioPrefix

    // list all objects under prefix
    let allKeys: string[]
    try {
      allKeys = await s3().listFiles(MEETINGS_BUCKET, keyPrefix)
    } catch (err) {
      console.error(`[retention] خطا در listFiles جلسه ${meeting.id}: ${err}`)
      hadError = true
      continue
    }

    const audioKeys = allKeys.filter((k) => !isTranscriptKey(k))
    const transcriptKeys = allKeys.filter((k) => isTranscriptKey(k))

    console.log(`  جلسه ${meeting.id}  "${meeting.title}"  (ended: ${meeting.endedAt?.toISOString() ?? '—'})`)
    console.log(`    صوت: ${audioKeys.length} شیء  |  transcript: ${transcriptKeys.length} شیء`)

    if (audioKeys.length > 0) {
      for (const k of audioKeys) {
        console.log(`    حذف می‌شود: ${k}`)
      }
    } else {
      console.log(`    (شیء صوتی برای حذف وجود ندارد)`)
    }

    if (dryRun) continue

    // --apply: delete audio objects, then update DB
    let deleteOk = true
    for (const key of audioKeys) {
      try {
        await s3().delete(MEETINGS_BUCKET, key)
      } catch (err) {
        console.error(`    خطا در حذف ${key}: ${err}`)
        deleteOk = false
        hadError = true
      }
    }

    if (!deleteOk) {
      console.error(`    جلسه ${meeting.id}: برخی اشیاء حذف نشد — audioDeletedAt به‌روز نمی‌شود.`)
      continue
    }

    await db.meeting.update({
      where: { id: meeting.id },
      data: { audioDeletedAt: new Date() },
    })
    console.log(`    audioDeletedAt ثبت شد.`)
  }

  console.log()
  if (dryRun) {
    console.log('[retention] Dry-run تمام شد — هیچ تغییری اعمال نشد.')
  } else {
    console.log('[retention] تمام شد.')
  }

  if (hadError) process.exit(1)
}

main()
  .catch((err) => {
    console.error('[retention] خطای مهلک:', err)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
