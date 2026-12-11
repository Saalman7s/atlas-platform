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
