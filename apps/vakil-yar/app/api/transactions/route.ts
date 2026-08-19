import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireTenant } from '@/lib/current-user'

/**
 * GET /api/transactions
 * نمونه‌ی حداقلی برای اثبات قاعده‌ی S1-C: tenantId همیشه از سشن. UI مالی ساده در S1-F می‌آید.
 */
export async function GET() {
  const { tenantId } = await requireTenant()
  const transactions = await db.transaction.findMany({
    where: { tenantId },
    orderBy: { occurredAt: 'desc' },
    select: { id: true, type: true, amount: true, description: true, occurredAt: true },
  })
  return NextResponse.json({ success: true, transactions })
}
