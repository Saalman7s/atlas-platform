import { getClubScope } from '@/bonyad/lib/clubs/access'
import { db } from '@/bonyad/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  const scope = await getClubScope()
  if (!scope || (scope.role !== 'ADMIN' && scope.role !== 'SUPER_ADMIN')) {
    return NextResponse.json({ error: 'فقط مدیر سازمان می‌تواند پشتیبان بگیرد.' }, { status: 403 })
  }
  const sessions = await db.growthClubAttendanceSession.findMany({
    where: { organizationId: scope.organizationId },
    include: { records: true },
  })
  const clubs = await db.growthClub.findMany({ where: { organizationId: scope.organizationId } })
  return NextResponse.json({ organizationId: scope.organizationId, exportedAt: new Date().toISOString(), clubs, sessions })
}
