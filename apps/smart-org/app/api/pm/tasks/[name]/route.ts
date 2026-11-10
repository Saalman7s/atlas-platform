// app/api/pm/tasks/[name] — ویرایش یک تسک (PATCH).
//
// یک مسیر برای دو کار، چون هر دو یک PUT روی همان سند است:
//   - کانبان فقط `{ status }` می‌فرستد ⇒ `setTaskStatus` (که `completed_on` را
//     خودش مدیریت می‌کند)
//   - Sheet ی ویرایش فیلدها را می‌فرستد ⇒ `updateTask`
// اگر هر دو آمد، اول فیلدها بعد وضعیت — تا «انجام‌شده» روی سند تکمیل‌شده بنشیند.
//
// گیت نقش در `lib/pm/tasks.ts` است (دفاع در عمق)، پس این‌جا تکرار نمی‌شود؛
// خطاها همه از `pmErrorResponse`.
import { NextRequest, NextResponse } from 'next/server'
import { pmErrorResponse, requirePmContext } from '@/lib/pm/guard'
import { isTaskPriority, isTaskStatus, setTaskStatus, updateTask, type UpdateTaskInput } from '@/lib/pm/tasks'
import type { ErpTaskStatus } from '@/lib/pm/types'
import { hours, isoDate, text } from '../_validate'

export const dynamic = 'force-dynamic'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  try {
    const ctx = await requirePmContext()
    const { name } = await params
    const taskName = decodeURIComponent(name)

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ success: false, error: 'داده نامعتبر' }, { status: 422 })
    }
    const b = (body ?? {}) as Record<string, unknown>

    // وضعیت: فقط مقدار استاندارد ERPNext. مقدار ناشناخته سکوت نمی‌شود.
    let status: ErpTaskStatus | null = null
    if (b['status'] !== undefined) {
      if (!isTaskStatus(b['status'])) {
        return NextResponse.json({ success: false, error: 'وضعیت نامعتبر است' }, { status: 422 })
      }
      status = b['status']
    }

    const patch: UpdateTaskInput = {}

    if (b['subject'] !== undefined) {
      const subject = typeof b['subject'] === 'string' ? b['subject'].trim() : ''
      if (subject.length < 2) {
        return NextResponse.json(
          { success: false, error: 'موضوع تسک الزامی است (حداقل ۲ نویسه)' },
          { status: 422 },
        )
      }
      patch.subject = subject.slice(0, 140)
    }

    if (b['priority'] !== undefined) {
      if (!isTaskPriority(b['priority'])) {
        return NextResponse.json({ success: false, error: 'اولویت نامعتبر است' }, { status: 422 })
      }
      patch.priority = b['priority']
    }

    if (b['exp_start_date'] !== undefined) patch.exp_start_date = isoDate(b['exp_start_date'])
    if (b['exp_end_date'] !== undefined) patch.exp_end_date = isoDate(b['exp_end_date'])
    if (patch.exp_start_date && patch.exp_end_date && patch.exp_end_date < patch.exp_start_date) {
      return NextResponse.json(
        { success: false, error: 'مهلت نمی‌تواند پیش از تاریخ شروع باشد' },
        { status: 422 },
      )
    }

    if (b['expected_time'] !== undefined) {
      const h = hours(b['expected_time'])
      if (h === 'invalid') {
        return NextResponse.json(
          { success: false, error: 'ساعت برآورد باید عددی بین ۰ و ۱۰۰۰ باشد' },
          { status: 422 },
        )
      }
      patch.expected_time = h
    }

    if (b['parent_task'] !== undefined) patch.parent_task = text(b['parent_task'], 140)
    if (b['atlas_target_value'] !== undefined) patch.atlas_target_value = text(b['atlas_target_value'], 140)
    if (b['atlas_expected_output'] !== undefined) {
      patch.atlas_expected_output = text(b['atlas_expected_output'], 500)
    }
    if (b['atlas_session_code'] !== undefined) patch.atlas_session_code = text(b['atlas_session_code'], 60)
    if (b['atlas_unit'] !== undefined) patch.atlas_unit = text(b['atlas_unit'], 60)

    const hasFields = Object.keys(patch).length > 0
    if (!hasFields && status === null) {
      return NextResponse.json({ success: false, error: 'چیزی برای تغییر نیست' }, { status: 422 })
    }

    let task = hasFields ? await updateTask(ctx, taskName, patch) : null
    if (status !== null) task = await setTaskStatus(ctx, taskName, status)

    return NextResponse.json({ success: true, data: task })
  } catch (e) {
    return pmErrorResponse(e)
  }
}
