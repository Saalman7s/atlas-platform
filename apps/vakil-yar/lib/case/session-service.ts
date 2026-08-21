// ثبت/مشاهده‌ی جلسه‌ی دادگاه — رجوع به lib/case/case-service.ts برای قاعده‌ی دیدپذیری پرونده.
import { db } from '@/lib/db'
import type { CurrentUser } from '@/lib/current-user'
import { can } from '@/lib/current-user'

async function assertCaseVisible(user: CurrentUser, tenantId: string, caseId: string) {
  const record = await db.case.findFirst({ where: { id: caseId, tenantId } })
  if (!record) throw new Error('NOT_FOUND')

  if (await can(user, 'case.view.office')) return record
  if ((await can(user, 'case.manage.own')) && record.ownerMembershipId === user.membershipId) return record
  if ((await can(user, 'case.view.assigned')) && record.assignedMembershipId === user.membershipId) return record
  throw new Error('FORBIDDEN')
}

export async function listCourtSessions(user: CurrentUser, tenantId: string, caseId: string) {
  await assertCaseVisible(user, tenantId, caseId)
  return db.courtSession.findMany({ where: { tenantId, caseId }, orderBy: { sessionAt: 'asc' } })
}

export type CreateCourtSessionInput = {
  sessionAt: string // ISO datetime
  location?: string
  note?: string
}

/** ثبت جلسه فقط برای کسی که پرونده را مدیریت می‌کند (مالک یا سرپرست) — کارآموز فقط می‌بیند */
export async function createCourtSession(user: CurrentUser, tenantId: string, caseId: string, input: CreateCourtSessionInput) {
  const record = await assertCaseVisible(user, tenantId, caseId)
  const isOwner = (await can(user, 'case.manage.own')) && record.ownerMembershipId === user.membershipId
  const isSupervisor = await can(user, 'case.view.office')
  if (!isOwner && !isSupervisor) throw new Error('FORBIDDEN')

  return db.courtSession.create({
    data: {
      tenantId,
      caseId,
      sessionAt: new Date(input.sessionAt),
      location: input.location,
      note: input.note,
    },
  })
}
