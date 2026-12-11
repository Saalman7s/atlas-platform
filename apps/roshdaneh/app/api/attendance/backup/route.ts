import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { isOrgAdmin } from '@/bonyad/lib/permissions'
import { mkdir, writeFile, readdir, stat, unlink } from 'node:fs/promises'
import path from 'node:path'

export async function GET(request?: Request) {
  const req = request ?? new Request('http://localhost/api/attendance/backup')
  const secret = process.env.CRON_SECRET ?? ''
  const cronHeader = req.headers.get('x-cron-secret') ?? ''
  const isCron = !!secret && cronHeader === secret

  if (isCron) {
    const backupDir = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups')
    await mkdir(backupDir, { recursive: true })
    const orgs = await db.organization.findMany({ select: { id: true } })
    const files: string[] = []
    for (const o of orgs) {
      const [clubs, sessions] = await Promise.all([
        db.growthClub.findMany({ where: { organizationId: o.id } }),
        db.growthClubAttendanceSession.findMany({ where: { organizationId: o.id }, include: { records: true } }),
      ])
      const payload = { organizationId: o.id, exportedAt: new Date().toISOString(), clubs, sessions }
      const file = path.join(backupDir, `backup-${o.id}-${Date.now()}.json`)
      await writeFile(file, JSON.stringify(payload), 'utf8')
      files.push(file)
    }

    // Clean up backup files older than 30 days.
    const entries = await readdir(backupDir).catch(() => [])
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
    for (const name of entries) {
      if (!name.startsWith('backup-') || !name.endsWith('.json')) continue
      const full = path.join(backupDir, name)
      const info = await stat(full).catch(() => null)
      if (info && info.mtimeMs < cutoff) await unlink(full).catch(() => {})
    }

    return NextResponse.json({ mode: 'cron', exportedAt: new Date().toISOString(), organizations: orgs.length, files })
  }

  const scope = await getClubScope()
  if (!scope || !isOrgAdmin(scope.role)) {
    return NextResponse.json({ error: 'فقط مدیر سازمان می‌تواند پشتیبان بگیرد.' }, { status: 403 })
  }
  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { organizationId: scope.organizationId },
    include: { records: true },
  })
  const clubs = await db.growthClub.findMany({ where: { organizationId: scope.organizationId } })
  return NextResponse.json({ organizationId: scope.organizationId, exportedAt: new Date().toISOString(), clubs, sessions })
}

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET ?? ''
  const cronHeader = request.headers.get('x-cron-secret') ?? ''
  const isCron = !!secret && cronHeader === secret

  let body: { organizationId?: string; clubs?: any[]; sessions?: any[] }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'بدنهٔ درخواست JSON نیست.' }, { status: 400 })
  }

  let orgId: string | null = null
  if (isCron) {
    orgId = body.organizationId ?? null
    if (!orgId) return NextResponse.json({ error: 'organizationId لازم است.' }, { status: 400 })
  } else {
    const scope = await getClubScope()
    if (!scope || !isOrgAdmin(scope.role)) {
      return NextResponse.json({ error: 'فقط مدیر سازمان می‌تواند بازیابی کند.' }, { status: 403 })
    }
    orgId = scope.organizationId
  }

  const org = await db.organization.findUnique({ where: { id: orgId }, select: { id: true } })
  if (!org) return NextResponse.json({ error: 'سازمان پیدا نشد.' }, { status: 404 })

  const clubs = Array.isArray(body.clubs) ? body.clubs : []
  const sessions = Array.isArray(body.sessions) ? body.sessions : []

  let clubCount = 0
  let sessionCount = 0
  let recordCount = 0

  await db.$transaction(async (tx) => {
    for (const c of clubs) {
      if (!c?.id || !c?.slug || !c?.name) continue
      const { id: clubId, organizationId: _o, ...clubData } = c
      await tx.growthClub.upsert({
        where: { id: clubId },
        update: { ...clubData, organizationId: orgId },
        create: { id: clubId, ...clubData, organizationId: orgId },
      })
      clubCount++
    }
    for (const s of sessions) {
      if (!s?.id || !s?.clubId || !s?.createdById || !s?.title || !s?.sessionDate) continue
      const records = Array.isArray(s.records) ? s.records : []
      const { id: sessionId, organizationId: _o2, records: _r, ...sessionData } = s
      await tx.growthClubAttendanceSession.upsert({
        where: { id: sessionId },
        update: { ...sessionData, organizationId: orgId, clubId: s.clubId },
        create: { id: sessionId, ...sessionData, organizationId: orgId, clubId: s.clubId },
      })
      sessionCount++
      for (const r of records) {
        if (!r?.id || !r?.membershipId || !r?.status) continue
        const { id: recordId, sessionId: _sid, ...recordData } = r
        await tx.growthClubAttendanceRecord.upsert({
          where: { id: recordId },
          update: { ...recordData, sessionId },
          create: { id: recordId, ...recordData, sessionId },
        })
        recordCount++
      }
    }
  })

  return NextResponse.json({ mode: isCron ? 'cron' : 'admin', organizationId: orgId, restored: { clubs: clubCount, sessions: sessionCount, records: recordCount } })
}
