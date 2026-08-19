import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireTenant } from '@/lib/current-user'

/**
 * GET /api/clients
 * نمونه‌ی حداقلی برای اثبات قاعده‌ی S1-C: tenantId همیشه از سشن (requireTenant())،
 * هرگز از query/body — نه فیلتر پذیرفتنی، نه قابل override. CRUD کامل موکل در S1-F می‌آید.
 */
export async function GET() {
  const { tenantId } = await requireTenant()
  const clients = await db.client.findMany({
    where: { tenantId },
    orderBy: { createdAt: 'desc' },
    select: { id: true, fullName: true, mobile: true, createdAt: true },
  })
  return NextResponse.json({ success: true, clients })
}
