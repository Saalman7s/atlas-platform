// منطق پرونده/جلسه — این فایل بخشی از «ردپای» ماژول lib/modules/case است (نه هسته)،
// دقیقاً طبق الگوی lib/resume/profile-service.ts در S1-E. صفحات app/dashboard/cases/**
// فقط از این فایل صدا می‌زنند، منطق Prisma مستقیم در page/route ننویسیم.
import { CaseStatus, CaseType, RoleKey } from '@/lib/db'
import { db } from '@/lib/db'
import type { CurrentUser } from '@/lib/current-user'
import { can } from '@/lib/current-user'

export type CaseFilters = {
  status?: CaseStatus
  caseType?: CaseType
  search?: string
  // فیلترهای S1-H روی فیلدهای جدید — بند ۴-۲ spec: «مجتمع، شهر، سال ورود، وضعیت، نتیجه»
  judicialComplex?: string
  city?: string
  entryYear?: number
  result?: string
}

/**
 * دیدپذیری پرونده بر اساس نقش:
 * - سرپرست با case.view.office: همه‌ی پرونده‌های مؤسسه
 * - وکیل با case.manage.own: پرونده‌هایی که مالک آن‌هاست (ownerMembershipId = خودش)
 * - کارآموز: هم case.manage.own (پرونده‌های خودش) و هم case.view.assigned (پرونده‌های
 *   تخصیص‌داده‌شده) دارد — این دو با OR ترکیب می‌شوند، نه اولویت‌بندی یکی روی دیگری
 * (رجوع به PROJECT_CONTEXT §۴ و دستورالعمل نشست: با can() نه شرط دستی روی roleKey)
 */
export async function listCasesForUser(user: CurrentUser, tenantId: string, filters: CaseFilters = {}) {
  const where: Record<string, unknown> = { tenantId }
  if (filters.status) where.status = filters.status
  if (filters.caseType) where.caseType = filters.caseType
  if (filters.search) {
    where.OR = [
      { caseNumber: { contains: filters.search, mode: 'insensitive' } },
      { subject: { contains: filters.search, mode: 'insensitive' } },
    ]
  }
  if (filters.judicialComplex) where.judicialComplex = { contains: filters.judicialComplex, mode: 'insensitive' }
  if (filters.city) where.city = { contains: filters.city, mode: 'insensitive' }
  if (filters.entryYear) where.entryYear = filters.entryYear
  if (filters.result) where.result = { contains: filters.result, mode: 'insensitive' }

  if (await can(user, 'case.view.office')) {
    // سرپرست — کل پرونده‌های دفتر
  } else {
    // کارآموز می‌تواند هم مالک پرونده‌ی خودش باشد (case.manage.own) و هم پرونده‌ای
    // تخصیص‌داده‌شده ببیند (case.view.assigned) — این دو باید OR شوند، نه اولویت‌بندی
    // یکی روی دیگری (وگرنه با گرفتن case.manage.own، دید پرونده‌های تخصیصی‌اش را از دست می‌دهد).
    const visibility: Record<string, unknown>[] = []
    if (await can(user, 'case.manage.own')) visibility.push({ ownerMembershipId: user.membershipId })
    if (await can(user, 'case.view.assigned')) visibility.push({ assignedMembershipId: user.membershipId })
    if (visibility.length === 0) return []
    where.AND = [{ OR: visibility }]
  }

  return db.case.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      client: { select: { id: true, fullName: true } },
      ownerMembership: { include: { user: { select: { fullName: true } } } },
      assignedMembership: { include: { user: { select: { fullName: true } } } },
      _count: { select: { courtSessions: true } },
    },
  })
}

export type CreateCaseInput = {
  caseNumber: string
  branch?: string
  court?: string
  caseType: CaseType
  opposingParty?: string
  subject: string
  archiveNumber?: string
  internalNumber?: string
  roleInCase?: string
  representationMode?: string
  judicialComplex?: string
  city?: string
  entryYear?: number
  closureYear?: number
  result?: string
  // موکل: یا clientId (موجود) یا clientName (تازه ساخته می‌شود) — clientId اولویت دارد
  clientId?: string
  clientName?: string
  clientMobile?: string
}

/**
 * ایجاد پرونده — برای هر کسی که case.manage.own دارد (وکیل مستقل، کارآموز) و هم سرپرست
 * (case.assign، چون سرپرست پرونده را می‌سازد و بعد به کارآموز تخصیص می‌دهد؛ رجوع به تست
 * دود پایان اسپرینت).
 * پرونده همیشه با ownerMembershipId = سازنده ایجاد می‌شود.
 */
export async function createCase(user: CurrentUser, tenantId: string, input: CreateCaseInput) {
  const allowed = (await can(user, 'case.manage.own')) || (await can(user, 'case.assign'))
  if (!allowed || !user.membershipId) throw new Error('FORBIDDEN')

  // موکل — انتخاب inline (clientId، باید متعلق به همین تنانت باشد) یا ساخت inline (clientName)
  let clientId: string | undefined
  if (input.clientId) {
    const existing = await db.client.findFirst({ where: { id: input.clientId, tenantId } })
    if (!existing) throw new Error('INVALID_CLIENT')
    clientId = existing.id
  } else if (input.clientName?.trim()) {
    const client = await db.client.create({
      data: { tenantId, fullName: input.clientName.trim(), mobile: input.clientMobile?.trim() || undefined },
    })
    clientId = client.id
  }

  return db.case.create({
    data: {
      tenantId,
      ownerMembershipId: user.membershipId,
      clientId,
      caseNumber: input.caseNumber,
      branch: input.branch,
      court: input.court,
      caseType: input.caseType,
      opposingParty: input.opposingParty,
      subject: input.subject,
      status: CaseStatus.OPEN,
      archiveNumber: input.archiveNumber,
      internalNumber: input.internalNumber,
      roleInCase: input.roleInCase,
      representationMode: input.representationMode,
      judicialComplex: input.judicialComplex,
      city: input.city,
      entryYear: input.entryYear,
      closureYear: input.closureYear,
      result: input.result,
    },
  })
}

async function assertCaseVisible(user: CurrentUser, tenantId: string, caseId: string) {
  const record = await db.case.findFirst({ where: { id: caseId, tenantId } })
  if (!record) throw new Error('NOT_FOUND')

  if (await can(user, 'case.view.office')) return record
  if ((await can(user, 'case.manage.own')) && record.ownerMembershipId === user.membershipId) return record
  if ((await can(user, 'case.view.assigned')) && record.assignedMembershipId === user.membershipId) return record
  throw new Error('FORBIDDEN')
}

export async function getCaseDetail(user: CurrentUser, tenantId: string, caseId: string) {
  await assertCaseVisible(user, tenantId, caseId)
  return db.case.findFirst({
    where: { id: caseId, tenantId },
    include: {
      client: true,
      ownerMembership: { include: { user: { select: { fullName: true, mobile: true } } } },
      assignedMembership: { include: { user: { select: { fullName: true, mobile: true } } } },
      courtSessions: { orderBy: { sessionAt: 'asc' } },
      transactions: { orderBy: { occurredAt: 'desc' } },
    },
  })
}

/** تخصیص/تغییر تخصیص پرونده به کارآموز — فقط سرپرست (case.assign) */
export async function assignCase(user: CurrentUser, tenantId: string, caseId: string, assignedMembershipId: string | null) {
  if (!(await can(user, 'case.assign'))) throw new Error('FORBIDDEN')
  const record = await db.case.findFirst({ where: { id: caseId, tenantId } })
  if (!record) throw new Error('NOT_FOUND')

  if (assignedMembershipId) {
    const membership = await db.membership.findFirst({
      where: { id: assignedMembershipId, tenantId, roleKey: RoleKey.TRAINEE },
    })
    if (!membership) throw new Error('INVALID_ASSIGNEE')
  }

  return db.case.update({ where: { id: caseId }, data: { assignedMembershipId } })
}

export type UpdateCaseInput = Partial<Omit<CreateCaseInput, 'clientId' | 'clientName' | 'clientMobile'>> & { status?: CaseStatus }

/** ویرایش فیلدهای پایه‌ی پرونده — مالک پرونده یا سرپرست */
export async function updateCase(user: CurrentUser, tenantId: string, caseId: string, input: UpdateCaseInput) {
  const record = await db.case.findFirst({ where: { id: caseId, tenantId } })
  if (!record) throw new Error('NOT_FOUND')

  const isOwner = (await can(user, 'case.manage.own')) && record.ownerMembershipId === user.membershipId
  const isSupervisor = await can(user, 'case.view.office')
  if (!isOwner && !isSupervisor) throw new Error('FORBIDDEN')

  return db.case.update({ where: { id: caseId }, data: input })
}
