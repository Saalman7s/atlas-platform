import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const scope = await getClubScope()
  if (!scope || (scope.role !== 'ADMIN' && scope.role !== 'SUPER_ADMIN')) {
    return NextResponse.json({ error: 'فقط مدیر سازمان می‌تواند پاک‌سازی کند.' }, { status: 403 })
  }
  const body = await request.json().catch(() => ({})) as { days?: number }
  const days = Math.max(30, Math.min(365, Number(body.days) || 90))
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  const res = await db.attendanceAuditLog.deleteMany({
    where: { organizationId: scope.organizationId, createdAt: { lt: cutoff } },
  })
  return NextResponse.json({ deleted: res.count, cutoff: cutoff.toISOString() })
}
