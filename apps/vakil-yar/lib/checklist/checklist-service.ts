// چک‌لیست اقدامات — S1-L. الگوی این فایل دقیقاً از lib/case/case-service.ts کپی شده:
// دیدپذیری با can() (نه شرط دستی روی roleKey)، tenantId همیشه پارامتر ورودی (از
// requireTenant() در route می‌آید، نه از این فایل).
//
// دو نوع رکورد در همین مدل ChecklistItem (schema.prisma):
// - «اقدام» — assignedByMembershipId پر است: سرپرست (task.manage) برای یک کارآموز مشخص
//   تعریف می‌کند؛ فقط خودِ آن کارآموز (membershipId) حق تیک‌زدن دارد.
// - «چک‌لیست شخصی» — assignedByMembershipId خالی است: هر کاربری با قابلیت
//   checklist.manage (طبق lib/auth/plans.ts فعلاً فقط نقش TRAINEE) برای خودش می‌سازد.
import { RoleKey } from '@/lib/db'
import { db } from '@/lib/db'
import type { CurrentUser } from '@/lib/current-user'
import { can } from '@/lib/current-user'

const CHECKLIST_INCLUDE = {
  membership: { include: { user: { select: { fullName: true } } } },
  assignedByMembership: { include: { user: { select: { fullName: true } } } },
  case: { select: { id: true, caseNumber: true, subject: true } },
} as const

/**
 * اقدامات (سرپرستی) — دیدپذیری دقیقاً مثل case-service:
 * - سرپرست با task.manage: همه‌ی اقدامات تعریف‌شده در کل دفتر (هر کارآموزی)
 * - کارآموز با checklist.manage: فقط اقداماتی که به خودش تخصیص داده شده
 */
export async function listAssignedChecklist(user: CurrentUser, tenantId: string) {
  if (await can(user, 'task.manage')) {
    return db.checklistItem.findMany({
      where: { tenantId, assignedByMembershipId: { not: null } },
      include: CHECKLIST_INCLUDE,
      orderBy: { createdAt: 'desc' },
    })
  }
  if ((await can(user, 'checklist.manage')) && user.membershipId) {
    return db.checklistItem.findMany({
      where: { tenantId, membershipId: user.membershipId, assignedByMembershipId: { not: null } },
      include: CHECKLIST_INCLUDE,
      orderBy: { createdAt: 'desc' },
    })
  }
  return []
}

/** چک‌لیست روزانه‌ی شخصی — فقط صاحبش (checklist.manage)، هیچ‌کس دیگری (حتی سرپرست) نمی‌بیند */
export async function listPersonalChecklist(user: CurrentUser, tenantId: string) {
  if (!(await can(user, 'checklist.manage')) || !user.membershipId) return []
  return db.checklistItem.findMany({
    where: { tenantId, membershipId: user.membershipId, assignedByMembershipId: null },
    include: CHECKLIST_INCLUDE,
    orderBy: { createdAt: 'desc' },
  })
}

export type CreateAssignedChecklistInput = {
  title: string
  dueDate: string // ISO
  caseId?: string
  traineeMembershipId: string
}

/** فقط سرپرست با task.manage — طبق spec سه فیلد: عنوان، مهلت، پرونده؛ + انتخاب کارآموز (اجباری، چون «برای کارآموز» تعریف می‌شود) */
export async function createAssignedChecklistItem(user: CurrentUser, tenantId: string, input: CreateAssignedChecklistInput) {
  if (!(await can(user, 'task.manage')) || !user.membershipId) throw new Error('FORBIDDEN')

  const trainee = await db.membership.findFirst({
    where: { id: input.traineeMembershipId, tenantId, roleKey: RoleKey.TRAINEE },
  })
  if (!trainee) throw new Error('INVALID_ASSIGNEE')

  if (input.caseId) {
    const record = await db.case.findFirst({ where: { id: input.caseId, tenantId } })
    if (!record) throw new Error('INVALID_CASE')
  }

  return db.checklistItem.create({
    data: {
      tenantId,
      membershipId: trainee.id,
      assignedByMembershipId: user.membershipId,
      caseId: input.caseId,
      title: input.title,
      dueDate: new Date(input.dueDate),
    },
    include: CHECKLIST_INCLUDE,
  })
}

export type CreatePersonalChecklistInput = {
  title: string
  dueDate?: string // ISO
  caseId?: string
}

/** فقط خودِ کاربر با checklist.manage — چک‌لیست شخصی، assignedByMembershipId همیشه null */
export async function createPersonalChecklistItem(user: CurrentUser, tenantId: string, input: CreatePersonalChecklistInput) {
  if (!(await can(user, 'checklist.manage')) || !user.membershipId) throw new Error('FORBIDDEN')

  if (input.caseId) {
    const record = await db.case.findFirst({ where: { id: input.caseId, tenantId } })
    if (!record) throw new Error('INVALID_CASE')
  }

  return db.checklistItem.create({
    data: {
      tenantId,
      membershipId: user.membershipId,
      caseId: input.caseId,
      title: input.title,
      dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
    },
    include: CHECKLIST_INCLUDE,
  })
}

/**
 * تیک‌زدن — طبق spec «کارآموز تیک می‌زند»: فقط صاحبِ اقدام (membershipId خودش) حق تغییر
 * done دارد، حتی سرپرستی که آن را تعریف کرده نمی‌تواند به‌جای کارآموز تیک بزند.
 */
export async function toggleChecklistItem(user: CurrentUser, tenantId: string, id: string, done: boolean) {
  if (!(await can(user, 'checklist.manage')) || !user.membershipId) throw new Error('FORBIDDEN')

  const record = await db.checklistItem.findFirst({ where: { id, tenantId } })
  if (!record) throw new Error('NOT_FOUND')
  if (record.membershipId !== user.membershipId) throw new Error('FORBIDDEN')

  return db.checklistItem.update({
    where: { id },
    data: { done },
    include: CHECKLIST_INCLUDE,
  })
}
