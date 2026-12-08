import { db, IssueStatus } from '@/bonyad/lib/hosting/db'
import type { CreateIssueValues, UpdateIssueValues } from '@/bonyad/lib/hosting/validations/issue'

export async function listIssues(tenantId: string, eventId: string) {
  return db.eventIssue.findMany({ where: { tenantId, eventId }, orderBy: { createdAt: 'desc' } })
}

/** نمای بین‌دوره‌ای: همه‌ی دوره‌های tenant، پیش‌فرض فقط OPEN — برای رجوع در دوره‌ی بعد. */
export async function listIssuesAcrossEvents(tenantId: string, status?: IssueStatus) {
  return db.eventIssue.findMany({
    where: { tenantId, ...(status ? { status } : {}) },
    include: { event: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  })
}

export async function createIssue(tenantId: string, eventId: string, createdById: string, data: CreateIssueValues) {
  await db.event.findFirstOrThrow({ where: { id: eventId, tenantId } })
  return db.eventIssue.create({
    data: {
      tenantId,
      eventId,
      createdById,
      category: data.category,
      severity: data.severity,
      title: data.title,
      description: data.description || null,
    },
  })
}

export async function updateIssue(tenantId: string, id: string, data: UpdateIssueValues) {
  const issue = await db.eventIssue.findFirst({ where: { id, tenantId } })
  if (!issue) throw new Error('NOT_FOUND: مورد یافت نشد')

  return db.eventIssue.update({
    where: { id },
    data: {
      ...data,
      description: data.description !== undefined ? data.description || null : undefined,
      resolvedAt: data.status === IssueStatus.RESOLVED ? new Date() : data.status ? null : undefined,
    },
  })
}

export async function deleteIssue(tenantId: string, id: string) {
  const issue = await db.eventIssue.findFirst({ where: { id, tenantId } })
  if (!issue) throw new Error('NOT_FOUND: مورد یافت نشد')
  await db.eventIssue.delete({ where: { id } })
}
