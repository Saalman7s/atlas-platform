import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const contractId = searchParams.get('contractId')
  const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : undefined
  const month = searchParams.get('month') ? parseInt(searchParams.get('month')!) : undefined

  const monthlyPayrolls = await prisma.monthlyPayroll.findMany({
    where: {
      ...(contractId && { contractId }),
      ...(year && { year }),
      ...(month && { month }),
    },
    include: {
      contract: {
        select: { id: true, name: true, city: true },
      },
      _count: {
        select: { payrollItems: true },
      },
    },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  })

  return NextResponse.json({ success: true, data: monthlyPayrolls })
}
