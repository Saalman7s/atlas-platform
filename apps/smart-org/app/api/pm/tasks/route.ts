// app/api/pm/tasks — فهرست (GET) و ساخت (POST) تسک‌های ERPNext.
//
// الگو و قرارداد پاسخ عیناً `app/api/pm/projects/route.ts` ی کارت ۶:
// `{ success: true, data }` / `{ success: false, error }`، همه‌ی خطاها از
// `pmErrorResponse` (هیچ status ی دست‌ساز) و `workspaceId` همیشه از سشن.
//
// سه نمای یک مسیر، با پارامتر — نه سه مسیر، تا با `[name]` ی داینامیک قاطی نشود
// (همان کار `?refs=1` ی کارت ۶):
//   `?assignees=1`      ⇒ فهرست کاربرهای قابل‌واگذاری
//   `?board=1&project=` ⇒ همه‌ی تسک‌های پروژه برای کانبان (بی صفحه‌بندی)
//   بی پارامتر          ⇒ فهرست صفحه‌بندی‌شده
import { NextRequest, NextResponse } from 'next/server'
import { pmErrorResponse, requirePmContext } from '@/lib/pm/guard'
import {
  BOARD_LIMIT,
  createTask,
  isTaskPriority,
  isTaskStatus,
  listAssignableUsers,
  listBoardTasks,
  listTasks,
} from '@/lib/pm/tasks'
import { hours, isoDate, text } from './_validate'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const ctx = await requirePmContext()
    const { searchParams } = new URL(req.url)
    const project = searchParams.get('project')?.trim() ?? ''

    if (searchParams.get('assignees') === '1') {
      const items = await listAssignableUsers(ctx)
      return NextResponse.json({ success: true, data: { items } })
    }

    if (searchParams.get('board') === '1') {
      if (project.length === 0) {
        return NextResponse.json({ success: false, error: 'پروژه الزامی است' }, { status: 422 })
      }
      const { items, truncated } = await listBoardTasks(ctx, project)
      return NextResponse.json({
        success: true,
        data: { items, truncated, limit: BOARD_LIMIT, canManage: ctx.canManage, erpUser: ctx.erpUser },
      })
    }

    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '20', 10) || 20))

    const { items, total } = await listTasks(ctx, {
      project,
      status: searchParams.get('status')?.trim() ?? '',
      priority: searchParams.get('priority')?.trim() ?? '',
      assignedToMe: searchParams.get('assignedToMe') === '1',
      search: searchParams.get('search')?.trim() ?? '',
      page,
      pageSize,
    })

    return NextResponse.json({
      success: true,
      data: { items, total, canManage: ctx.canManage, viewerRole: ctx.role, erpUser: ctx.erpUser },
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
        { success: false, error: 'ساخت تسک فقط برای مالک، ادمین و مدیر مجاز است.' },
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
    const subject = typeof b['subject'] === 'string' ? b['subject'].trim() : ''
    const project = typeof b['project'] === 'string' ? b['project'].trim() : ''

    if (subject.length < 2) {
      return NextResponse.json(
        { success: false, error: 'موضوع تسک الزامی است (حداقل ۲ نویسه)' },
        { status: 422 },
      )
    }
    if (subject.length > 140) {
      return NextResponse.json({ success: false, error: 'موضوع تسک بیش از حد بلند است' }, { status: 422 })
    }
    if (project.length === 0) {
      return NextResponse.json({ success: false, error: 'پروژه الزامی است' }, { status: 422 })
    }

    const start = isoDate(b['exp_start_date'])
    const end = isoDate(b['exp_end_date'])
    if (start && end && end < start) {
      return NextResponse.json(
        { success: false, error: 'مهلت نمی‌تواند پیش از تاریخ شروع باشد' },
        { status: 422 },
      )
    }

    const expectedTime = hours(b['expected_time'])
    if (expectedTime === 'invalid') {
      return NextResponse.json(
        { success: false, error: 'ساعت برآورد باید عددی بین ۰ و ۱۰۰۰ باشد' },
        { status: 422 },
      )
    }

    const task = await createTask(ctx, {
      subject,
      project,
      priority: isTaskPriority(b['priority']) ? b['priority'] : 'Low',
      status: isTaskStatus(b['status']) ? b['status'] : 'Open',
      exp_start_date: start,
      exp_end_date: end,
      expected_time: expectedTime,
      parent_task: text(b['parent_task'], 140),
      atlas_target_value: text(b['atlas_target_value'], 140),
      atlas_expected_output: text(b['atlas_expected_output'], 500),
      atlas_session_code: text(b['atlas_session_code'], 60),
      atlas_unit: text(b['atlas_unit'], 60),
    })

    return NextResponse.json({ success: true, data: task }, { status: 201 })
  } catch (e) {
    return pmErrorResponse(e)
  }
}
