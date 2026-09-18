import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { createFinanceTransaction, listTransactions } from '@/lib/finance/finance-service'
import { createFinanceTransactionSchema } from '@/lib/finance/validations'
import type { TransactionType } from '@/lib/db'

/**
 * GET /api/finance/transactions — فهرست تراکنش‌های حساب مالی با فیلتر (نوع/دسته/موکل/عضو/بازه‌ی تاریخ).
 * tenantId همیشه از سشن (requireTenant) — هرگز از query. دامنه‌ی دیدپذیری (شخصی/دفتر) داخل
 * lib/finance/finance-service.ts با can() تعیین می‌شود، نه اینجا.
 */
export async function GET(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  const sp = req.nextUrl.searchParams

  const type = sp.get('type')
  const category = sp.get('category') ?? undefined
  const clientId = sp.get('clientId') ?? undefined
  const membershipId = sp.get('membershipId') ?? undefined
  const fromDate = sp.get('fromDate') ?? undefined
  const toDate = sp.get('toDate') ?? undefined

  try {
    const transactions = await listTransactions(user, tenantId, {
      type: type === 'INCOME' || type === 'EXPENSE' ? (type as TransactionType) : undefined,
      category,
      clientId,
      membershipId,
      fromDate,
      toDate,
    })
    return NextResponse.json({ success: true, transactions })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'INVALID_MEMBER') {
      return NextResponse.json({ success: false, error: 'عضو نامعتبر' }, { status: 400 })
    }
    console.error('Finance transactions GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت تراکنش‌ها' }, { status: 500 })
  }
}

/** POST /api/finance/transactions — ثبت تراکنش با دسته‌بندی/موکل، برای صفحه‌ی حساب مالی مستقل. */
export async function POST(req: NextRequest) {
  const { user, tenantId } = await requireTenant()

  const body = await req.json()
  const parsed = createFinanceTransactionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const transaction = await createFinanceTransaction(user, tenantId, parsed.data)
    return NextResponse.json({ success: true, transaction })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    if (error instanceof Error && ['INVALID_MEMBER', 'INVALID_CLIENT', 'INVALID_CASE'].includes(error.message)) {
      return NextResponse.json({ success: false, error: 'ورودی نامعتبر' }, { status: 400 })
    }
    console.error('Finance transactions POST error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ثبت تراکنش' }, { status: 500 })
  }
}
