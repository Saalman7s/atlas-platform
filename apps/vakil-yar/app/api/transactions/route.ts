import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { can, requireTenant } from '@/lib/current-user'
import { createTransactionSchema } from '@/lib/validations/case'

/**
 * GET /api/transactions
 * نمونه‌ی حداقلی برای اثبات قاعده‌ی S1-C: tenantId همیشه از سشن.
 * گیت قابلیت (اشکال امنیتی رفع‌شده در بازبینی فراگیر همین نشست): بدون این چک، هر عضو
 * تنانت (حتی STAFF بدون هیچ دسترسی) کل تراکنش‌های مالی مؤسسه را می‌دید — همان قابلیتی
 * که صفحه‌ی حساب مالی با آن باز می‌شود (finance.simple.manage یا accounting.integrated.manage).
 */
export async function GET() {
  const { user, tenantId } = await requireTenant()
  if (!((await can(user, 'finance.simple.manage')) || (await can(user, 'accounting.integrated.manage')))) {
    return NextResponse.json({ success: false, error: 'دسترسی مجاز نیست' }, { status: 403 })
  }
  const transactions = await db.transaction.findMany({
    where: { tenantId },
    orderBy: { occurredAt: 'desc' },
    select: { id: true, type: true, amount: true, description: true, occurredAt: true },
  })
  return NextResponse.json({ success: true, transactions })
}

/** POST /api/transactions — ثبت هزینه/درآمد ساده (finance.simple.manage، طرح پایه‌ی مستقل) */
export async function POST(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  if (!(await can(user, 'finance.simple.manage')) || !user.membershipId) {
    return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
  }

  const body = await req.json()
  const parsed = createTransactionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const transaction = await db.transaction.create({
      data: {
        tenantId,
        membershipId: user.membershipId,
        caseId: parsed.data.caseId || undefined,
        type: parsed.data.type,
        amount: parsed.data.amount,
        description: parsed.data.description,
      },
    })
    return NextResponse.json({ success: true, transaction })
  } catch (error) {
    console.error('Transactions POST error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ثبت تراکنش' }, { status: 500 })
  }
}
