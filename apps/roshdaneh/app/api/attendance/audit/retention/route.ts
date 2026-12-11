import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'
import { isOrgAdmin } from '@/bonyad/lib/permissions'

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET ?? ''
  const cronHeader = request.headers.get('x-cron-secret') ?? ''
  const isCron = !!secret && cronHeader === secret

  const body = await request.json().catch(() => ({})) as { days?: number; organizationId?: string }
  const days = Math.max(30, Math.min(365, Number(body.days) || 90))
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

  if (isCron) {
    const res = await db.attendanceAuditLog.deleteMany({ where: { createdAt: { lt: cutoff } } })
    return NextResponse.json({ mode: 'cron', deleted: res.count, cutoff: cutoff.toISOString() })
  }

  const scope = await getClubScope()
  if (!scope || (scope.role !== 'ADMIN' && scope.role !== 'SUPER_ADMIN')) {
    return NextResponse.json({ error: 'فقط مدیر سازمان می‌تواند پاک‌سازی کند.' }, { status: 403 })
  }
  const orgId = body.organizationId || scope.organizationId
  if (orgId !== scope.organizationId && scope.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'دسترسی ندارید.' }, { status: 403 })
  }
  const res = await db.attendanceAuditLog.deleteMany({
    where: { organizationId: orgId, createdAt: { lt: cutoff } },
  })
  return NextResponse.json({ mode: 'admin', deleted: res.count, cutoff: cutoff.toISOString() })
}
