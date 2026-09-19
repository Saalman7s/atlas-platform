// منطق تقویم — سرور-فقط (import از @/lib/db دارد)، هرگز نباید از calendar-panel.tsx
// ('use client') مستقیم وارد شود. فقط app/dashboard/calendar/page.tsx و
// app/api/calendar/route.ts این فایل را صدا می‌زنند.
import { toGregorian } from '@atlas/persian-date'
import { db } from '@/lib/db'
import type { CurrentUser } from '@/lib/current-user'
import { can } from '@/lib/current-user'
import type { CalendarEvent } from './types'

/**
 * دیدپذیری رویدادهای تقویم — دقیقاً همان الگوی lib/case/case-service.ts خطوط ۳۴–۴۲
 * (کپی‌شده طبق دستورالعمل نشست، نه بازنویسی): سرپرست با case.view.office کل دفتر را
 * می‌بیند؛ وکیل/کارآموز OR بین case.manage.own (پرونده‌های خودش) و case.view.assigned
 * (پرونده‌های ارجاعی) می‌گیرد. چک‌لیست شخصی (بدون caseId) همیشه با membershipId خودِ
 * کاربر هم دیده می‌شود، چون اقدام شخصی به هیچ پرونده‌ای وصل نیست.
 */
export async function listCalendarEventsForUser(
  user: CurrentUser,
  tenantId: string,
  jalaliYear: number,
  jalaliMonth: number,
): Promise<CalendarEvent[]> {
  const gStart = toGregorian(jalaliYear, jalaliMonth, 1)
  const rangeStart = new Date(gStart.year, gStart.month - 1, gStart.day)
  const nextJMonth = jalaliMonth === 12 ? 1 : jalaliMonth + 1
  const nextJYear = jalaliMonth === 12 ? jalaliYear + 1 : jalaliYear
  const gEnd = toGregorian(nextJYear, nextJMonth, 1)
  const rangeEnd = new Date(gEnd.year, gEnd.month - 1, gEnd.day)

  const isOffice = await can(user, 'case.view.office')

  let visibleCases: { id: string; caseNumber: string; nextSessionAt: Date | null }[] = []
  if (isOffice) {
    // سرپرست — کل پرونده‌های دفتر
    visibleCases = await db.case.findMany({
      where: { tenantId },
      select: { id: true, caseNumber: true, nextSessionAt: true },
    })
  } else {
    // کارآموز می‌تواند هم مالک پرونده‌ی خودش باشد (case.manage.own) و هم پرونده‌ای
    // تخصیص‌داده‌شده ببیند (case.view.assigned) — این دو باید OR شوند، نه اولویت‌بندی
    // یکی روی دیگری (همان نکته‌ی case-service.ts).
    const visibility: Record<string, unknown>[] = []
    if (await can(user, 'case.manage.own')) visibility.push({ ownerMembershipId: user.membershipId })
    if (await can(user, 'case.view.assigned')) visibility.push({ assignedMembershipId: user.membershipId })
    if (visibility.length > 0) {
      visibleCases = await db.case.findMany({
        where: { tenantId, OR: visibility },
        select: { id: true, caseNumber: true, nextSessionAt: true },
      })
    }
  }
  const visibleCaseIds = visibleCases.map((c) => c.id)

  const events: CalendarEvent[] = []

  // منبع ۲: Case.nextSessionAt — مهلت پرونده
  for (const c of visibleCases) {
    if (c.nextSessionAt && c.nextSessionAt >= rangeStart && c.nextSessionAt < rangeEnd) {
      events.push({
        id: `case-deadline-${c.id}`,
        kind: 'deadline',
        title: `مهلت پرونده — ${c.caseNumber}`,
        date: c.nextSessionAt.toISOString(),
        caseId: c.id,
        caseNumber: c.caseNumber,
      })
    }
  }

  // منبع ۱: CourtSession — جلسه‌ی دادگاه
  if (visibleCaseIds.length > 0) {
    const sessions = await db.courtSession.findMany({
      where: { tenantId, caseId: { in: visibleCaseIds }, sessionAt: { gte: rangeStart, lt: rangeEnd } },
      include: { case: { select: { caseNumber: true } } },
    })
    for (const s of sessions) {
      events.push({
        id: `session-${s.id}`,
        kind: 'session',
        title: `جلسه دادگاه — ${s.case.caseNumber}${s.location ? ` (${s.location})` : ''}`,
        date: s.sessionAt.toISOString(),
        caseId: s.caseId,
        caseNumber: s.case.caseNumber,
      })
    }
  }

  // منبع ۳: ChecklistItem.dueDate — اقدام مهلت‌دار. اقدام شخصی (بدون caseId) طبق
  // membershipId خودِ کاربر همیشه دیده می‌شود؛ سرپرست همه‌ی اقدام‌های دفتر را می‌بیند.
  const checklistWhere: Record<string, unknown> = {
    tenantId,
    dueDate: { gte: rangeStart, lt: rangeEnd },
  }
  if (!isOffice) {
    const orClauses: Record<string, unknown>[] = [{ membershipId: user.membershipId }]
    if (visibleCaseIds.length > 0) orClauses.push({ caseId: { in: visibleCaseIds } })
    checklistWhere.OR = orClauses
  }
  const checklistItems = await db.checklistItem.findMany({
    where: checklistWhere,
    include: { case: { select: { caseNumber: true } } },
  })
  for (const item of checklistItems) {
    if (!item.dueDate) continue
    events.push({
      id: `task-${item.id}`,
      kind: 'task',
      title: item.title,
      date: item.dueDate.toISOString(),
      caseId: item.caseId,
      caseNumber: item.case?.caseNumber ?? null,
      done: item.done,
    })
  }

  return events.sort((a, b) => a.date.localeCompare(b.date))
}
