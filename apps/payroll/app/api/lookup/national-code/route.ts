import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const nationalCode = searchParams.get('nationalCode')

  if (!nationalCode || nationalCode.trim() === '') {
    return NextResponse.json({ error: 'کد ملی الزامی است' }, { status: 400 })
  }

  const personnel = await prisma.payrollPersonnel.findFirst({
    where: { nationalCode: nationalCode.trim(), deletedAt: null },
    include: {
      contract: {
        select: { id: true, name: true, city: true },
      },
      payrollItems: {
        include: {
          monthlyPayroll: {
            select: {
              id: true,
              month: true,
              year: true,
              workDays: true,
              status: true,
              importMethod: true,
            },
          },
        },
        orderBy: [
          { monthlyPayroll: { year: 'desc' } },
          { monthlyPayroll: { month: 'desc' } },
        ],
      },
    },
  })

  if (!personnel) {
    return NextResponse.json({ error: 'پرسنل با این کد ملی یافت نشد' }, { status: 404 })
  }

  return NextResponse.json({ success: true, data: personnel })
}
