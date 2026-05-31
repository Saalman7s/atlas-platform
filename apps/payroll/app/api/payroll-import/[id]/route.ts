import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    const importRecord = await db.payrollImport.findUnique({
      where: { id: params.id },
      include: {
        contract: {
          select: { id: true, name: true, province: true, city: true },
        },
        uploadedBy: {
          select: { id: true, name: true, email: true },
        },
      },
    })

    if (!importRecord) {
      return NextResponse.json({ error: 'رکورد یافت نشد' }, { status: 404 })
    }

    // Get PayrollConfig for this contract
    const config = await db.payrollConfig.findUnique({
      where: { contractId: importRecord.contractId },
    })

    return NextResponse.json({
      success: true,
      import: importRecord,
      config,
    })
  } catch (error: any) {
    console.error('Get import error:', error)
    return NextResponse.json({ error: 'خطا در دریافت اطلاعات' }, { status: 500 })
  }
}
