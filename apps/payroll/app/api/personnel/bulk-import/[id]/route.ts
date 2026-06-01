import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'غیرمجاز' }, { status: 401 })
    }

    const { id } = await params
    const importRecord = await db.personnelImport.findUnique({
      where: { id },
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

    return NextResponse.json({
      success: true,
      import: importRecord,
    })
  } catch (error: any) {
    console.error('Get import error:', error)
    return NextResponse.json({ error: 'خطا در دریافت اطلاعات' }, { status: 500 })
  }
}
