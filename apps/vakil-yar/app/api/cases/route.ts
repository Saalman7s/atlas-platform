import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireTenant } from '@/lib/current-user'

/**
 * GET /api/cases
 * نمونه‌ی حداقلی برای اثبات قاعده‌ی S1-C: tenantId همیشه از سشن. CRUD کامل پرونده در S1-F می‌آید.
 */
export async function GET() {
  const { tenantId } = await requireTenant()
  const cases = await db.case.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, caseNumber: true, subject: true, status: true, createdAt: true },
  })
  return NextResponse.json({ success: true, cases })
}
