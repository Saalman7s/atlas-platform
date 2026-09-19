import { NextRequest, NextResponse } from 'next/server'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import { requireTenant } from '@/lib/current-user'
import { listCalendarEventsForUser } from '@/lib/calendar/calendar-service'

/**
 * GET /api/calendar?year=1405&month=6 — رویدادهای یک ماه شمسی، بر اساس دیدپذیری کاربر
 * (CourtSession + Case.nextSessionAt + ChecklistItem.dueDate). tenantId همیشه از سشن
 * می‌آید، هرگز از query — requireTenant() (خط قرمز قراردادی).
 */
export async function GET(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  const { searchParams } = new URL(req.url)

  const yearParam = Number(searchParams.get('year'))
  const monthParam = Number(searchParams.get('month'))
  const jalaliYear = Number.isFinite(yearParam) && yearParam > 0 ? yearParam : getJalaliYear()
  const jalaliMonth = Number.isFinite(monthParam) && monthParam >= 1 && monthParam <= 12 ? monthParam : getJalaliMonth()

  try {
    const events = await listCalendarEventsForUser(user, tenantId, jalaliYear, jalaliMonth)
    return NextResponse.json({ success: true, events, jalaliYear, jalaliMonth })
  } catch (error) {
    console.error('Calendar GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت رویدادهای تقویم' }, { status: 500 })
  }
}
