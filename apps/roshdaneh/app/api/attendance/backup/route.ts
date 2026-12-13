import { auditFoundation, beginFoundationChange } from '@/lib/governance/foundation-admin'
import { governanceResponse } from '@/lib/governance/errors'
import { backupExport, backupRestore, canAccessOrganization, getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { authorizeAttendanceCron } from '@/lib/cron-auth'
import { randomUUID } from 'node:crypto'
import { mkdir, open, opendir, rename, stat, unlink } from 'node:fs/promises'
import path from 'node:path'

export async function GET(request?: Request) {
  const req = request ?? new Request('http://localhost/api/attendance/backup')
  const isCron = authorizeAttendanceCron(req, backupExport)

  if (isCron) {
    const backupDir = process.env.BACKUP_DIR || 'backups'
    await mkdir(backupDir, { recursive: true, mode: 0o700 })
    const orgs = await db.organization.findMany({ select: { id: true } })
    const files: string[] = []
    for (const o of orgs) {
      const [clubs, sessions] = await Promise.all([
        db.growthClub.findMany({ where: { organizationId: o.id } }),
        db.growthClubAttendanceSession.findMany({ where: { organizationId: o.id }, include: { records: true } }),
      ])
      const payload = { organizationId: o.id, exportedAt: new Date().toISOString(), clubs, sessions }
      const file = path.join(backupDir, `backup-${encodeURIComponent(o.id)}-${Date.now()}-${randomUUID()}.json`)
      const temporaryFile = `${file}.tmp`
      const handle = await open(temporaryFile, 'wx', 0o600)
      try {
        try {
          await handle.writeFile(JSON.stringify(payload), 'utf8')
        } finally {
          await handle.close()
        }
        await rename(temporaryFile, file)
      } catch (error) {
        await unlink(temporaryFile).catch(() => {})
        throw error
      }
      files.push(path.resolve(file))
    }

    // Clean up backup files older than 30 days.
    const entries = await opendir(backupDir).catch(() => null)
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000
    if (entries) {
      for await (const entry of entries) {
        if (!entry.isFile() || !entry.name.startsWith('backup-') || !entry.name.endsWith('.json')) continue
        const full = path.join(backupDir, entry.name)
        const info = await stat(full).catch(() => null)
        if (info && info.mtimeMs < cutoff) await unlink(full).catch(() => {})
      }
    }

    return NextResponse.json({ mode: 'cron', exportedAt: new Date().toISOString(), organizations: orgs.length, files })
  }

  const scope = await getClubScope()
  if (!scope || !canAccessOrganization(scope, backupExport)) {
    return NextResponse.json({ error: 'فقط مدیر سازمان می‌تواند پشتیبان بگیرد.' }, { status: 403 })
  }
  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { organizationId: scope.organizationId },
    include: { records: true },
  })
  const clubs = await db.growthClub.findMany({ where: { organizationId: scope.organizationId } })
  return NextResponse.json(
    { organizationId: scope.organizationId, exportedAt: new Date().toISOString(), clubs, sessions },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}

export async function POST(request: Request) {
  const isCron = authorizeAttendanceCron(request, backupRestore)

  let body: { organizationId?: string; clubs?: any[]; sessions?: any[]; reauthPassword?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'بدنهٔ درخواست JSON نیست.' }, { status: 400 })
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'بدنهٔ بازیابی باید یک شیء JSON باشد.' }, { status: 400 })
  }

  let orgId: string | null = null
  let confirm: Awaited<ReturnType<typeof beginFoundationChange>> | undefined
  if (isCron) {
    orgId = typeof body.organizationId === 'string' ? body.organizationId : null
    if (!orgId) return NextResponse.json({ error: 'organizationId لازم است.' }, { status: 400 })
  } else {
    const scope = await getClubScope()
    if (!scope || !canAccessOrganization(scope, backupRestore)) {
      return NextResponse.json({ error: 'فقط مدیر سازمان می‌تواند بازیابی کند.' }, { status: 403 })
    }
    orgId = scope.organizationId
    try {
      confirm = await beginFoundationChange(scope.userId, orgId, body.reauthPassword, backupRestore)
    } catch (error) {
      return governanceResponse(error) ?? NextResponse.json({ error: 'بررسی دسترسی بازیابی انجام نشد.' }, { status: 503 })
    }
  }

  const org = await db.organization.findUnique({ where: { id: orgId }, select: { id: true } })
  if (!org) return NextResponse.json({ error: 'سازمان پیدا نشد.' }, { status: 404 })

  const clubs = Array.isArray(body.clubs) ? body.clubs : []
  const sessions = Array.isArray(body.sessions) ? body.sessions : []

  const ATTENDANCE_STATUSES = new Set(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'])
  const errors: string[] = []
  const clubIdsInPayload = new Set(clubs.map((c: any) => c?.id).filter(Boolean))

  // Validate clubs.
  for (const c of clubs) {
    if (!c || typeof c !== 'object') { errors.push('club باید شیء باشد.'); continue }
    if (typeof c.id !== 'string' || !c.id) { errors.push('club.id لازم است.'); continue }
    if (typeof c.slug !== 'string' || !c.slug) errors.push(`club ${c.id}: slug لازم است.`)
    if (typeof c.name !== 'string' || !c.name) errors.push(`club ${c.id}: name لازم است.`)
    const existing = await db.growthClub.findUnique({ where: { id: c.id }, select: { organizationId: true } })
    if (existing && existing.organizationId !== orgId) errors.push(`club ${c.id}: متعلق به سازمان دیگری است.`)
  }

  // Validate sessions.
  for (const s of sessions) {
    if (!s || typeof s !== 'object') { errors.push('session باید شیء باشد.'); continue }
    if (typeof s.id !== 'string' || !s.id) { errors.push('session.id لازم است.'); continue }
    if (typeof s.clubId !== 'string' || !s.clubId) errors.push(`session ${s.id}: clubId لازم است.`)
    if (typeof s.createdById !== 'string' || !s.createdById) errors.push(`session ${s.id}: createdById لازم است.`)
    if (typeof s.title !== 'string' || !s.title) errors.push(`session ${s.id}: title لازم است.`)
    if (!s.sessionDate || isNaN(Date.parse(s.sessionDate))) errors.push(`session ${s.id}: sessionDate نامعتبر است.`)

    // club must be in this org (existing or in payload).
    if (typeof s.clubId === 'string' && s.clubId) {
      if (!clubIdsInPayload.has(s.clubId)) {
        const club = await db.growthClub.findUnique({ where: { id: s.clubId }, select: { organizationId: true } })
        if (!club || club.organizationId !== orgId) errors.push(`session ${s.id}: clubId در این سازمان نیست.`)
      }
    }
    // createdById must exist.
    if (typeof s.createdById === 'string' && s.createdById) {
      const user = await db.user.findUnique({ where: { id: s.createdById }, select: { id: true } })
      if (!user) errors.push(`session ${s.id}: createdById نامعتبر است.`)
    }
    const existingSession = typeof s.id === 'string' && s.id
      ? await db.growthClubAttendanceSession.findUnique({ where: { id: s.id }, select: { organizationId: true } })
      : null
    if (existingSession && existingSession.organizationId !== orgId) errors.push(`session ${s.id}: متعلق به سازمان دیگری است.`)

    const records = Array.isArray(s.records) ? s.records : (s.records == null ? [] : null)
    if (records === null) { errors.push(`session ${s.id}: records باید آرایه باشد.`); continue }
    for (const r of records) {
      if (!r || typeof r !== 'object') { errors.push(`session ${s.id}: record باید شیء باشد.`); continue }
      if (typeof r.id !== 'string' || !r.id) { errors.push(`session ${s.id}: record.id لازم است.`); continue }
      if (typeof r.membershipId !== 'string' || !r.membershipId) errors.push(`session ${s.id} record ${r.id}: membershipId لازم است.`)
      if (typeof r.status !== 'string' || !ATTENDANCE_STATUSES.has(r.status)) errors.push(`session ${s.id} record ${r.id}: status نامعتبر است.`)
      if (typeof r.membershipId === 'string' && r.membershipId) {
        const m = await db.growthClubMember.findUnique({ where: { id: r.membershipId }, select: { clubId: true } })
        if (!m) errors.push(`session ${s.id} record ${r.id}: membershipId پیدا نشد.`)
        else if (m.clubId !== s.clubId) errors.push(`session ${s.id} record ${r.id}: membership به این باشگاه تعلق ندارد.`)
      }
    }
  }

  if (errors.length > 0) {
    return NextResponse.json({ error: 'دادهٔ پشتیبان نامعتبر است.', details: errors }, { status: 400 })
  }

  const CLUB_RELATION_FIELDS = new Set(['organization', 'members', 'attendanceSessions', 'posts', 'excuseRequests'])
  const SESSION_RELATION_FIELDS = new Set(['organization', 'club', 'createdBy', 'records', 'excuseRequests'])
  const RECORD_RELATION_FIELDS = new Set(['session', 'membership'])

  let clubCount = 0
  let sessionCount = 0
  let recordCount = 0

  try {
    await db.$transaction(async (tx) => {
      const actor = await confirm?.(tx)
      for (const c of clubs) {
        const { id: clubId, organizationId: _o, ...rest } = c
        const clubData: Record<string, any> = {}
        for (const [k, v] of Object.entries(rest)) {
          if (!CLUB_RELATION_FIELDS.has(k)) clubData[k] = v
        }
        await tx.growthClub.upsert({
          where: { id: clubId, organizationId: orgId },
          update: { ...clubData, organizationId: orgId } as any,
          create: { id: clubId, ...clubData, organizationId: orgId } as any,
        })
        clubCount++
      }
      for (const s of sessions) {
        const records = Array.isArray(s.records) ? s.records : []
        const { id: sessionId, organizationId: _o2, records: _r, ...rest } = s
        const sessionData: Record<string, any> = {}
        for (const [k, v] of Object.entries(rest)) {
          if (!SESSION_RELATION_FIELDS.has(k)) sessionData[k] = v
        }
        await tx.growthClubAttendanceSession.upsert({
          where: { id: sessionId, organizationId: orgId },
          update: { ...sessionData, organizationId: orgId, clubId: s.clubId } as any,
          create: { id: sessionId, ...sessionData, organizationId: orgId, clubId: s.clubId } as any,
        })
        sessionCount++
        for (const r of records) {
          const { id: recordId, sessionId: _sid, ...restR } = r
          const recordData: Record<string, any> = {}
          for (const [k, v] of Object.entries(restR)) {
            if (!RECORD_RELATION_FIELDS.has(k)) recordData[k] = v
          }
          await tx.growthClubAttendanceRecord.upsert({
            where: { id: recordId, sessionId },
            update: { ...recordData, sessionId } as any,
            create: { id: recordId, ...recordData, sessionId } as any,
          })
          recordCount++
        }
      }
      if (actor) await auditFoundation(tx, actor, actor.organizationId, 'ATTENDANCE_BACKUP_RESTORE', { clubCount, sessionCount, recordCount })
    }, { isolationLevel: 'Serializable' })
  } catch (error) {
    const denied = governanceResponse(error)
    if (denied) return denied
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'شناسه‌های پشتیبان با داده‌های موجود تداخل دارند.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'بازیابی ناموفق بود.' }, { status: 500 })
  }

  return NextResponse.json({ mode: isCron ? 'cron' : 'admin', organizationId: orgId, restored: { clubs: clubCount, sessions: sessionCount, records: recordCount } })
}
