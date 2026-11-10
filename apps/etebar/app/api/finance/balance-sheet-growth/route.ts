import { NextResponse } from 'next/server'
import { requireSession, jsonError } from '@/lib/api-helpers'
import { FINANCE_ADMIN_ROLES } from '@/lib/authz/roles'
import { getBalanceSheetGrowth } from '@/lib/finance/balance-sheet-growth'
import type { AtlasRole } from '@atlas/auth'

// ETB-M20 card 1 — فقط مدیریت مالی تعاونی (SUPER_ADMIN/ADMIN) این داده را می‌بیند؛ همان
// الگوی `app/api/expenses/stats/route.ts`.
export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  if (!FINANCE_ADMIN_ROLES.includes(user.role as AtlasRole)) return jsonError('دسترسی غیرمجاز', 403)

  const data = await getBalanceSheetGrowth()
  return NextResponse.json({ success: true, data })
}
