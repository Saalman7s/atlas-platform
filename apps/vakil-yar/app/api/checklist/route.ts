import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import {
  createAssignedChecklistItem,
  createPersonalChecklistItem,
  listAssignedChecklist,
  listPersonalChecklist,
} from '@/lib/checklist/checklist-service'
import { createAssignedChecklistSchema, createPersonalChecklistSchema } from '@/lib/checklist/validations'

/** GET /api/checklist — اقدامات (سرپرستی) + چک‌لیست شخصی، هر دو با دیدپذیری checklist-service.ts */
export async function GET() {
  const { user, tenantId } = await requireTenant()
  try {
    const [assigned, personal] = await Promise.all([
      listAssignedChecklist(user, tenantId),
      listPersonalChecklist(user, tenantId),
    ])
    return NextResponse.json({ success: true, assigned, personal })
  } catch (error) {
    console.error('Checklist GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت چک‌لیست' }, { status: 500 })
  }
}

/**
 * POST /api/checklist — دو نوع ورودی از همین یک endpoint، بر اساس وجود traineeMembershipId:
 * - با traineeMembershipId → اقدام سرپرستی (نیازمند task.manage)
 * - بدون traineeMembershipId → چک‌لیست شخصی خودِ کاربر (نیازمند checklist.manage)
 */
export async function POST(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  const body = await req.json()

  try {
    if (body?.traineeMembershipId) {
      const parsed = createAssignedChecklistSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
      }
      const created = await createAssignedChecklistItem(user, tenantId, parsed.data)
      return NextResponse.json({ success: true, item: created })
    }

    const parsed = createPersonalChecklistSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
    }
    const created = await createPersonalChecklistItem(user, tenantId, parsed.data)
    return NextResponse.json({ success: true, item: created })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'INVALID_ASSIGNEE') {
      return NextResponse.json({ success: false, error: 'کارآموز انتخاب‌شده معتبر نیست' }, { status: 400 })
    }
    if (error instanceof Error && error.message === 'INVALID_CASE') {
      return NextResponse.json({ success: false, error: 'پرونده‌ی انتخاب‌شده معتبر نیست' }, { status: 400 })
    }
    console.error('Checklist POST error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ثبت اقدام' }, { status: 500 })
  }
}
