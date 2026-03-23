import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

  const [byStatusRaw, byTypeRaw, bySupplierRaw, expiringSoon] = await Promise.all([
    db.contract.groupBy({ by: ['status'], _count: true, _sum: { totalAmount: true } }),
    db.contract.groupBy({ by: ['type'], _count: true, _sum: { totalAmount: true } }),
    db.$queryRaw<{ supplierId: string; supplierName: string; count: bigint; totalAmount: bigint }[]>`
      SELECT c."supplierId", s.name as "supplierName", COUNT(c.id) as count, COALESCE(SUM(c."totalAmount"),0)::bigint as "totalAmount"
      FROM contracts c LEFT JOIN suppliers s ON s.id = c."supplierId"
      WHERE c."supplierId" IS NOT NULL
      GROUP BY c."supplierId", s.name ORDER BY count DESC LIMIT 10
    `,
    db.contract.findMany({
      where: { status: 'ACTIVE', endDate: { lte: thirtyDaysFromNow, gte: new Date() } },
      include: { supplier: { select: { name: true } } },
      orderBy: { endDate: 'asc' },
    }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      byStatus: byStatusRaw.map((r) => ({ status: r.status, count: r._count, totalAmount: r._sum.totalAmount?.toString() ?? '0' })),
      byType: byTypeRaw.map((r) => ({ type: r.type, count: r._count, totalAmount: r._sum.totalAmount?.toString() ?? '0' })),
      bySupplier: bySupplierRaw.map((r) => ({ supplierId: r.supplierId, supplierName: r.supplierName, count: Number(r.count), totalAmount: r.totalAmount.toString() })),
      expiringSoon: expiringSoon.map((c) => ({ ...c, totalAmount: c.totalAmount.toString(), maxCreditAmount: c.maxCreditAmount?.toString() ?? null })),
    },
  })
}
