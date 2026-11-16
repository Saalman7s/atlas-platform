import { NextResponse } from 'next/server'
import { requireSession, jsonError } from '@/lib/api-helpers'
import { getBalanceSheetGrowth } from '@/lib/finance/balance-sheet-growth'

// سعید ۱۴۰۵/۰۸/۲۵ — همه‌ی اعضای لاگین‌کرده می‌توانند داده‌ی رشد ترازنامه را ببینند؛
// بررسی نقش (۴۰۳) برداشته شد. ۴۰۱ برای کاربر بدون احراز هویت پابرجاست.
// FINANCE_ADMIN_ROLES هنوز در expenses/promotions استفاده می‌شود — دست‌نخورده ماند.
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const data = await getBalanceSheetGrowth()
  return NextResponse.json({ success: true, data })
}
