import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { createCase, listCasesForUser } from '@/lib/case/case-service'
import { createCaseSchema } from '@/lib/validations/case'
import { CaseStatus, CaseType } from '@/lib/db'

/**
 * GET /api/cases — لیست پرونده‌ها بر اساس نقش (case.view.office/case.manage.own/case.view.assigned)
 * + فیلترهای پایه (status, caseType, search)
 */
export async function GET(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  const { searchParams } = new URL(req.url)

  const statusParam = searchParams.get('status')
  const caseTypeParam = searchParams.get('caseType')
  const search = searchParams.get('search') ?? undefined
  const judicialComplex = searchParams.get('judicialComplex') ?? undefined
  const city = searchParams.get('city') ?? undefined
  const result = searchParams.get('result') ?? undefined
  const entryYearParam = searchParams.get('entryYear')
  const entryYear = entryYearParam ? Number(entryYearParam) : undefined

  try {
    const cases = await listCasesForUser(user, tenantId, {
      status: statusParam && statusParam in CaseStatus ? (statusParam as CaseStatus) : undefined,
      caseType: caseTypeParam && caseTypeParam in CaseType ? (caseTypeParam as CaseType) : undefined,
      search,
      judicialComplex,
      city,
      result,
      entryYear: entryYear && !Number.isNaN(entryYear) ? entryYear : undefined,
    })
    return NextResponse.json({ success: true, cases })
  } catch (error) {
    console.error('Cases GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت پرونده‌ها' }, { status: 500 })
  }
}

/** POST /api/cases — ثبت پرونده‌ی جدید (وکیل مستقل یا سرپرست، همیشه با مالکیت سازنده) */
export async function POST(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  const body = await req.json()
  const parsed = createCaseSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const created = await createCase(user, tenantId, parsed.data)
    return NextResponse.json({ success: true, case: created })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'INVALID_CLIENT') {
      return NextResponse.json({ success: false, error: 'موکل انتخاب‌شده معتبر نیست' }, { status: 400 })
    }
    console.error('Cases POST error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ثبت پرونده' }, { status: 500 })
  }
}
