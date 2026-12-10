/**
 * One-time migration: copy PushJob, PushSubscription and PushUserPreference
 * rows from bonyad_roshd_db (roshdaneh) into bonyad_roshd_hosting_db (bonyad).
 *
 * Source tables may no longer exist in the generated Prisma client, so reads
 * use raw SQL. Writes use the bonyad Prisma client.
 *
 * Usage:
 *   ROSHDANEH_DATABASE_URL=... BONYAD_ROSHD_DATABASE_URL=... \
 *     npx tsx apps/roshdaneh/scripts/migrate-push-to-bonyad.ts
 *
 * Safe to re-run: uses upserts keyed on unique columns (endpoint / id / userId).
 */
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient as RoshdanehClient } from '@prisma/roshdaneh-client'
import { PrismaClient as BonyadClient } from '@prisma/bonyad-roshd-client'

const srcUrl = process.env.ROSHDANEH_DATABASE_URL
const dstUrl = process.env.BONYAD_ROSHD_DATABASE_URL
if (!srcUrl || !dstUrl) {
  console.error('ROSHDANEH_DATABASE_URL and BONYAD_ROSHD_DATABASE_URL are required')
  process.exit(1)
}

// Source client is only used for raw queries; the generated model types are ignored.
const src = new RoshdanehClient({ adapter: new PrismaPg({ connectionString: srcUrl }) })
const dst = new BonyadClient({ adapter: new PrismaPg({ connectionString: dstUrl }) })

async function main() {
  // 1. PushSubscription (upsert by endpoint)
  let subs: any[] = []
  try { subs = await src.$queryRawUnsafe('SELECT * FROM "PushSubscription"') } catch (e) { console.warn('[migrate] PushSubscription table missing or unreadable, skipping') }
  console.log(`[migrate] copying ${subs.length} push subscriptions`)
  for (const s of subs) {
    await dst.pushSubscription.upsert({
      where: { endpoint: s.endpoint },
      update: { userId: s.userId, p256dh: s.p256dh, auth: s.auth, userAgent: s.userAgent, lastUsedAt: s.lastUsedAt ?? new Date(), createdAt: s.createdAt ?? new Date() },
      create: { id: s.id, userId: s.userId, endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth, userAgent: s.userAgent, lastUsedAt: s.lastUsedAt ?? new Date(), createdAt: s.createdAt ?? new Date() },
    })
  }

  // 2. PushJob (upsert by id)
  let jobs: any[] = []
  try { jobs = await src.$queryRawUnsafe('SELECT * FROM "PushJob"') } catch (e) { console.warn('[migrate] PushJob table missing or unreadable, skipping') }
  console.log(`[migrate] copying ${jobs.length} push jobs`)
  for (const j of jobs) {
    await dst.pushJob.upsert({
      where: { id: j.id },
      update: {},
      create: {
        id: j.id, userId: j.userId, clubId: j.clubId, batchId: j.batchId, endpoint: j.endpoint,
        p256dh: j.p256dh, auth: j.auth, title: j.title, body: j.body, url: j.url,
        status: j.status, attempts: j.attempts, maxAttempts: j.maxAttempts, nextAttemptAt: j.nextAttemptAt ?? new Date(),
        lockedAt: j.lockedAt, lockToken: j.lockToken, lastError: j.lastError, createdAt: j.createdAt ?? new Date(), updatedAt: j.updatedAt ?? new Date(),
      },
    })
  }

  // 3. PushUserPreference (from roshdaneh User.profileData.pushPreferences)
  let users: any[] = []
  try { users = await src.$queryRawUnsafe('SELECT id, "profileData" FROM "User"') } catch (e) { console.warn('[migrate] User table missing or unreadable, skipping prefs') }
  let prefs = 0
  for (const u of users) {
    const pd = (u.profileData && typeof u.profileData === 'object' && !Array.isArray(u.profileData)) ? u.profileData : {}
    const p = (pd as any)?.pushPreferences as { enabled?: boolean; quietStart?: string; quietEnd?: string } | undefined
    if (!p) continue
    await dst.pushUserPreference.upsert({
      where: { userId: u.id },
      update: { enabled: p.enabled ?? true, quietStart: p.quietStart ?? null, quietEnd: p.quietEnd ?? null },
      create: { userId: u.id, enabled: p.enabled ?? true, quietStart: p.quietStart ?? null, quietEnd: p.quietEnd ?? null },
    })
    prefs += 1
  }
  console.log(`[migrate] copied ${prefs} user push preferences`)

  console.log('[migrate] done')
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(async () => { await src.$disconnect(); await dst.$disconnect() })