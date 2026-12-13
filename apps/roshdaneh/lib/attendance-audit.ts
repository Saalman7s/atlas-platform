import { db, type Prisma } from '@/bonyad/lib/db'

type AuditInput = {
  organizationId: string
  clubId?: string | null
  sessionId?: string | null
  actorId: string
  action: string
  details?: Prisma.InputJsonValue
}

export function recordAttendanceAudit(client: Prisma.TransactionClient, input: AuditInput) {
  return client.attendanceAuditLog.create({ data: input })
}

export async function logAttendanceAudit(input: Omit<AuditInput, 'details'> & { details?: unknown }) {
  try {
    await recordAttendanceAudit(db, { ...input, details: input.details as Prisma.InputJsonValue | undefined })
  } catch (e) {
    console.error('[attendance-audit] failed', e)
  }
}
