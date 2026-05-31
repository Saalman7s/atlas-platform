import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params

  try {
    const payroll = await prisma.monthlyPayroll.findUnique({
      where: { id },
      include: {
        contract: {
          select: {
            id: true,
            name: true,
            city: true,
          },
        },
        payrollItems: {
          select: {
            id: true,
            imageUrl: true,
            personnel: {
              select: {
                nationalCode: true,
                personnelCode: true,
              },
            },
          },
        },
      },
    })

    if (!payroll) {
      return NextResponse.json({ error: 'دوره حقوقی یافت نشد' }, { status: 404 })
    }

    // استخراج فایل‌های تطبیق نیافته از metadata
    let unmatchedFiles: Array<{ fileName: string; identifier: string }> = []

    if (payroll.metadata && typeof payroll.metadata === 'object') {
      const metadata = payroll.metadata as any
      if (Array.isArray(metadata.unmatchedFiles)) {
        unmatchedFiles = metadata.unmatchedFiles
      }
    }

    return NextResponse.json({
      success: true,
      payroll: {
        id: payroll.id,
        month: payroll.month,
        year: payroll.year,
        contractId: payroll.contractId,
        contract: payroll.contract,
      },
      unmatchedFiles,
    })
  } catch (error: any) {
    console.error('Error fetching unmatched files:', error)
    return NextResponse.json(
      { error: error.message || 'خطا در دریافت اطلاعات' },
      { status: 500 }
    )
  }
}
