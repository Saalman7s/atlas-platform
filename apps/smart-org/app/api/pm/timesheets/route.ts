// app/api/pm/timesheets — ساعت‌های کاربر جاری (GET) و ثبت ساعت (POST).
//
// قرارداد پاسخ: `{ success: true, data }` / `{ success: false, error }`
// (همان الگوی `app/api/pm/projects/route.ts`).
//
// GET  ?from=YYYY-MM-DD&to=YYYY-MM-DD  — ساعت‌های خودِ کاربر در بازه
//      &project=PROJ-####  (اختیاری)
//      &task=TASK-####     (اختیاری)
// POST { task?, project?, activity_type, dateIso, hours, description? } — ثبت ساعت
import { NextRequest, NextResponse } from 'next/server'
import { currentJalaliWeek, listActivityTypes, listMyTimesheets, logHours } from '@/lib/pm/timesheets'
import { pmErrorResponse, requirePmContext } from '@/lib/pm/guard'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePmContext()
    const { searchParams } = new URL(req.url)

    // اگر `?types=1` داده شده فهرست نوع فعالیت‌ها برمی‌گرداند (برای dialog)
    if (searchParams.get('types') === '1') {
      const types = await listActivityTypes(ctx)
      return NextResponse.json({ success: true, data: { types } })
    }

    // بازه‌ی پیش‌فرض: هفته‌ی جاری شمسی
    const week = currentJalaliWeek()
    const fromIso = searchParams.get('from') ?? week.fromIso
    const toIso = searchParams.get('to') ?? week.toIso
    const project = searchParams.get('project') || null
    const task = searchParams.get('task') || null

    if (!isIsoDate(fromIso) || !isIsoDate(toIso)) {
      return NextResponse.json({ success: false, error: 'بازه‌ی تاریخ نامعتبر است' }, { status: 422 })
    }

    const items = await listMyTimesheets(ctx, { fromIso, toIso, project, task })
    const totalHours = Math.round(items.reduce((s, r) => s + r.total_hours, 0) * 100) / 100

    return NextResponse.json({ success: true, data: { items, totalHours, fromIso, toIso } })
  } catch (e) {
    return pmErrorResponse(e)
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePmContext()

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ success: false, error: 'داده نامعتبر است' }, { status: 422 })
    }

    const b = (body ?? {}) as Record<string, unknown>
    const activityType = typeof b['activity_type'] === 'string' ? b['activity_type'].trim() : ''
    const dateIso = typeof b['dateIso'] === 'string' ? b['dateIso'].trim() : ''
    const hours = typeof b['hours'] === 'number' ? b['hours'] : Number(b['hours'])
    const task = typeof b['task'] === 'string' && b['task'].trim() ? b['task'].trim() : null
    const project = typeof b['project'] === 'string' && b['project'].trim() ? b['project'].trim() : null
    const description =
      typeof b['description'] === 'string' && b['description'].trim() ? b['description'].trim() : null

    if (!activityType) {
      return NextResponse.json({ success: false, error: 'نوع فعالیت الزامی است' }, { status: 422 })
    }
    if (!isIsoDate(dateIso)) {
      return NextResponse.json({ success: false, error: 'تاریخ نامعتبر است (YYYY-MM-DD)' }, { status: 422 })
    }
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      return NextResponse.json({ success: false, error: 'ساعت باید عددی بین ۰ و ۲۴ باشد' }, { status: 422 })
    }

    const result = await logHours(ctx, { task, project, activity_type: activityType, dateIso, hours, description })
    return NextResponse.json({ success: true, data: result }, { status: 201 })
  } catch (e) {
    return pmErrorResponse(e)
  }
}

function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  return !Number.isNaN(new Date(`${s}T00:00:00Z`).getTime())
}
