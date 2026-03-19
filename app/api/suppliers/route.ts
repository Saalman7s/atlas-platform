import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })

  const sp = req.nextUrl.searchParams
  const search = sp.get('search') ?? ''
  const limit = Math.min(50, parseInt(sp.get('limit') ?? '20'))

  const suppliers = await db.supplier.findMany({
    where: {
      isActive: true,
      ...(session.user.role !== 'SUPER_ADMIN' && session.user.organizationId
        ? { OR: [{ organizationId: session.user.organizationId }, { organizationId: null }] } : {}),
      ...(search ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { code: { contains: search, mode: 'insensitive' } },
          { category: { contains: search, mode: 'insensitive' } },
        ],
      } : {}),
    },
    select: { id: true, name: true, code: true, category: true, city: true, phone: true },
    orderBy: { name: 'asc' },
    take: limit,
  })

  return NextResponse.json({ success: true, data: suppliers })
}
