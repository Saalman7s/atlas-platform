import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { assignCase, getCaseDetail, updateCase } from '@/lib/case/case-service'
import { assignCaseSchema, updateCaseSchema } from '@/lib/validations/case'

type Params = { params: Promise<{ id: string }> }

/** GET /api/cases/[id] — جزئیات پرونده + جلسات + تراکنش‌ها (دیدپذیری طبق case-service) */
export async function GET(_req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  const { id } = await params
  try {
    const record = await getCaseDetail(user, tenantId, id)
    return NextResponse.json({ success: true, case: record })
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ success: false, error: 'پرونده یافت نشد' }, { status: 404 })
    }
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    console.error('Case GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت پرونده' }, { status: 500 })
  }
}

/**
 * PATCH /api/cases/[id] — ویرایش فیلدهای پایه، یا تخصیص به کارآموز اگر بدنه فقط
 * assignedMembershipId داشته باشد (رجوع به case.assign در lib/case/case-service.ts)
 */
export async function PATCH(req: NextRequest, { params }: Params) {
  const { user, tenantId } = await requireTenant()
  const { id } = await params
  const body = await req.json()

  try {
    if ('assignedMembershipId' in body && Object.keys(body).length === 1) {
      const parsed = assignCaseSchema.safeParse(body)
      if (!parsed.success) {
        return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
      }
      const updated = await assignCase(user, tenantId, id, parsed.data.assignedMembershipId)
      return NextResponse.json({ success: true, case: updated })
    }

    const parsed = updateCaseSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
    }
    const updated = await updateCase(user, tenantId, id, parsed.data)
    return NextResponse.json({ success: true, case: updated })
  } catch (error) {
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ success: false, error: 'پرونده یافت نشد' }, { status: 404 })
    }
    if (error instanceof Error && (error.message === 'FORBIDDEN' || error.message === 'INVALID_ASSIGNEE')) {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید یا کارآموز نامعتبر است' }, { status: 403 })
    }
    console.error('Case PATCH error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ویرایش پرونده' }, { status: 500 })
  }
}
