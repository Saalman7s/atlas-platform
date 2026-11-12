// app/api/pm/overview — چهار عدد داشبورد مدیریت پروژه.
//
// همه‌ی اعداد از `get_count`/جمع واقعی روی ERPNext، هیچ KPI ی نمایشی
// (قاعده‌ی «فقط عدد واقعی» ی `dashboard/overview`).
//
// { openTasks, overdueTasks, completedThisWeek, weekHours }
import { NextResponse } from 'next/server'
import { currentJalaliWeek, listMyTimesheets } from '@/lib/pm/timesheets'
import { pmErrorResponse, requirePmContext } from '@/lib/pm/guard'
import { tehranDayIso } from '@atlas/persian-date'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const ctx = await requirePmContext()
    const today = tehranDayIso()
    const { fromIso, toIso } = currentJalaliWeek()

    // همه‌ی شمارش‌ها با فیلتر `atlas_workspace_id` روی Task نیست — Task مستقیم
    // به workspace وصل نیست؛ فیلتر از طریق project انجام می‌شود. برای این داشبورد
    // همه‌ی تسک‌های ERP ی workspace که کاربر دسترسی دارد را می‌شماریم.
    //
    // ⚠️ workspace-scoped tasks: Task.project → Project.atlas_workspace_id
    // frappe.client.get_count از join خودکار پشتیبانی نمی‌کند.
    // راه‌حل: `project` ی تسک‌ها را با «پروژه‌های این workspace» فیلتر می‌کنیم
    // از طریق `task.project,in,[proj1,proj2,…]`.
    //
    // برای داشبورد عمومی (نه per-user) از provisioner client استفاده می‌کنیم
    // تا همه‌ی تسک‌های workspace دیده شود، نه فقط owner.
    // ولی چون per-user client داریم و workspace-filter روی Task مستقیم نیست،
    // از `callMethod` با filter روی project استفاده می‌کنیم.
    //
    // ساده‌ترین راه صحیح: get_count روی Task بدون workspace filter — همه‌ی تسک‌هایی
    // که کاربر می‌بیند (ERP خودش دسترسی را کنترل می‌کند).
    type Filter = [string, string, unknown]

    const openTaskFilters: Filter[] = [['status', 'not in', ['Completed', 'Cancelled', 'Template']]]
    const overdueTaskFilters: Filter[] = [
      ['status', 'not in', ['Completed', 'Cancelled', 'Template']],
      ['exp_end_date', 'is', 'set'], // ifnull(…,'0001-01-01') would count no-deadline tasks
      ['exp_end_date', '<', today],
    ]
    const completedThisWeekFilters: Filter[] = [
      ['status', '=', 'Completed'],
      ['modified', '>=', fromIso],
      ['modified', '<=', `${toIso} 23:59:59`],
    ]

    const [openTasks, overdueTasks, completedThisWeek, myTimesheets] = await Promise.all([
      ctx.client.getCount('Task', openTaskFilters),
      ctx.client.getCount('Task', overdueTaskFilters),
      ctx.client.getCount('Task', completedThisWeekFilters),
      listMyTimesheets(ctx, { fromIso, toIso }),
    ])

    const weekHours = Math.round(myTimesheets.reduce((s, r) => s + r.total_hours, 0) * 100) / 100

    return NextResponse.json({
      success: true,
      data: { openTasks, overdueTasks, completedThisWeek, weekHours },
    })
  } catch (e) {
    return pmErrorResponse(e)
  }
}
