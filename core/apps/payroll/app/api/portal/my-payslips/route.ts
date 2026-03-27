import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@etebar/database'
import { getPersonnelSession } from '@/lib/auth-personnel'

export async function GET(req: NextRequest) {
  const session = await getPersonnelSession(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : new Date().getFullYear()

  const payslips = await prisma.payslip.findMany({
    where: { personnelId: session.personnelId, year },
    select: { id: true, month: true, year: true, fileType: true, createdAt: true },
    orderBy: [{ year: 'desc' }, { month: 'desc' }],
  })

  return NextResponse.json({ success: true, year, data: payslips })
}
