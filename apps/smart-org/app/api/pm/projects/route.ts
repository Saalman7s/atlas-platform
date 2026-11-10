// app/api/pm/projects — فهرست (GET) و ساخت (POST) پروژه‌های ERPNext.
//
// گیت احراز هویت proxy.ts است؛ `requirePmContext()` دفاع در عمق و منبع
// workspaceId/نقش است. `workspaceId` ی ورودی **نادیده گرفته می‌شود** — همیشه از
// سشن می‌آید (همان قاعده‌ی `app/api/users/route.ts`).
//
// قرارداد پاسخ: `{ success: true, data }` / `{ success: false, error }`.
import { NextRequest, NextResponse } from 'next/server'
import { pmErrorResponse, requirePmContext } from '@/lib/pm/guard'
import { createProject, listProjectRefs, listProjects } from '@/lib/pm/projects'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePmContext()
    const { searchParams } = new URL(req.url)

    // `?refs=1` — فهرست کوتاه برای Select ی کارت‌های ۷/۸، بی صفحه‌بندی.
    if (searchParams.get('refs') === '1') {
      const items = await listProjectRefs(ctx)
      return NextResponse.json({ success: true, data: { items } })
    }

    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '20', 10) || 20))
    const search = searchParams.get('search')?.trim() ?? ''
    const status = searchParams.get('status')?.trim() ?? ''

    const { items, total } = await listProjects(ctx, { search, status, page, pageSize })

    return NextResponse.json({
      success: true,
      data: { items, total, canManage: ctx.canManage, viewerRole: ctx.role },
    })
  } catch (e) {
    return pmErrorResponse(e)
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await requirePmContext()
    if (!ctx.canManage) {
      return NextResponse.json(
        { success: false, error: 'ساخت پروژه فقط برای مالک، ادمین و مدیر مجاز است.' },
        { status: 403 },
      )
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ success: false, error: 'داده نامعتبر' }, { status: 422 })
    }

    const b = (body ?? {}) as Record<string, unknown>
    const projectName = typeof b['project_name'] === 'string' ? b['project_name'].trim() : ''
    const customer = typeof b['customer'] === 'string' && b['customer'].trim() ? b['customer'].trim() : null
    const start = isoDate(b['expected_start_date'])
    const end = isoDate(b['expected_end_date'])

    if (projectName.length < 2) {
      return NextResponse.json({ success: false, error: 'نام پروژه الزامی است (حداقل ۲ نویسه)' }, { status: 422 })
    }
    if (projectName.length > 140) {
      return NextResponse.json({ success: false, error: 'نام پروژه بیش از حد بلند است' }, { status: 422 })
    }
    if (start && end && end < start) {
      return NextResponse.json(
        { success: false, error: 'تاریخ پایان نمی‌تواند پیش از تاریخ شروع باشد' },
        { status: 422 },
      )
    }

    const project = await createProject(ctx, {
      project_name: projectName,
      customer,
      expected_start_date: start,
      expected_end_date: end,
    })

    return NextResponse.json({ success: true, data: project }, { status: 201 })
  } catch (e) {
    return pmErrorResponse(e)
  }
}

/** فقط `YYYY-MM-DD` پذیرفته می‌شود — همان چیزی که `JalaliDatePicker` می‌دهد. */
function isoDate(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const d = new Date(`${s}T00:00:00Z`)
  return Number.isNaN(d.getTime()) ? null : s
}
