import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { attendanceAuditDelete, attendanceJobManage, backupExport, backupRestore, canAccessOrganization, getClubScope } from '@/bonyad/lib/clubs/access'
import { allow, authorize, platformScope, type Permission } from '@/lib/governance/policy'

const scheduler = {
  id: 'attendance-scheduler',
  grants: allow(platformScope, [attendanceJobManage, attendanceAuditDelete, backupExport, backupRestore]),
}

export function authorizeAttendanceCron(request: Request, permission: Permission, allowBearer = false) {
  const secret = process.env.CRON_SECRET
  const header = request.headers.get('x-cron-secret')
  const provided = header || (allowBearer ? request.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1] : undefined)
  if (!secret || !provided) return false
  const expected = Buffer.from(secret)
  const received = Buffer.from(provided)
  return expected.length === received.length && timingSafeEqual(expected, received) && authorize(scheduler, permission, platformScope).allowed
}

export async function getAttendanceJobAccess(request: Request, globalOnly = false) {
  if (authorizeAttendanceCron(request, attendanceJobManage, true)) return { organizationId: null }
  const scope = await getClubScope()
  if (scope && authorize(scope.actor, attendanceJobManage, platformScope).allowed) return { organizationId: null }
  if (scope && !globalOnly && canAccessOrganization(scope, attendanceJobManage)) return { organizationId: scope.organizationId }
  return NextResponse.json({ error: 'دسترسی مجاز نیست.' }, { status: 403 })
}
