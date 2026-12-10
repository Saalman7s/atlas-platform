import { db } from '@/bonyad/lib/db'

export async function logAttendanceAudit(input: {
  organizationId: string
  clubId?: string | null
  sessionId?: string | null
  actorId: string
  action: string
  details?: unknown
}) {
  try {
    await db.attendanceAuditLog.create({
      data: {
        organizationId: input.organizationId,
        clubId: input.clubId ?? null,
        sessionId: input.sessionId ?? null,
        actorId: input.actorId,
        action: input.action,
        details: (input.details ?? null) as never,
      },
    })
  } catch (e) {
    console.error('[attendance-audit] failed', e)
  }
}
