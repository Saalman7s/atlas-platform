import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { listCasesForUser } from '@/lib/case/case-service'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

/**
 * POST /api/assistant/action — ثبت اقدامی که دستیار پیشنهاد داد و کاربر تأیید کرد (VKL-M10).
 * task ⇒ ChecklistItem (تقویم و چک‌لیست) · session ⇒ CourtSession (+ nextSessionAt پرونده اگر نزدیک‌تر است)
 */
export async function POST(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  const body = (await req.json().catch(() => ({}))) as {
    type?: string
    title?: string
    caseId?: string | null
    dateIso?: string
  }
  const title = (body.title || '').trim().slice(0, 200)
  const date = body.dateIso ? new Date(body.dateIso) : null
  if (!title || !date || Number.isNaN(date.getTime())) {
    return NextResponse.json({ success: false, error: 'عنوان یا تاریخ نامعتبر است' }, { status: 400 })
  }

  let caseId: string | null = null
  if (body.caseId) {
    const visible = await listCasesForUser(user, tenantId, {})
    const c = visible.find((x) => x.id === body.caseId)
    if (!c) return NextResponse.json({ success: false, error: 'پرونده در دسترس نیست' }, { status: 403 })
    caseId = c.id
  }

  if (body.type === 'session') {
    if (!caseId) return NextResponse.json({ success: false, error: 'جلسه‌ی دادگاه باید به پرونده وصل باشد' }, { status: 400 })
    const s = await db.courtSession.create({ data: { tenantId, caseId, sessionAt: date, note: title } })
    const c = await db.case.findUnique({ where: { id: caseId }, select: { nextSessionAt: true } })
    if (date > new Date() && (!c?.nextSessionAt || c.nextSessionAt < new Date() || date < c.nextSessionAt)) {
      await db.case.update({ where: { id: caseId }, data: { nextSessionAt: date } })
    }
    return NextResponse.json({ success: true, id: s.id, href: `/dashboard/cases/${caseId}` })
  }

  if (!user.membershipId) return NextResponse.json({ success: false, error: 'عضویت یافت نشد' }, { status: 400 })
  const item = await db.checklistItem.create({
    data: { tenantId, membershipId: user.membershipId, caseId, title, dueDate: date },
  })
  return NextResponse.json({ success: true, id: item.id, href: '/dashboard/calendar' })
}
