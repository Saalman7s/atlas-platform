import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getCreditSummary } from '@/lib/utils/credit-calc'

/**
 * GET /api/personnel/:id/credit-info
 * دریافت اطلاعات اعتبار پرسنل (اعتبار کلی، باقیمانده، اقساط فعال)
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'دسترسی غیرمجاز' },
        { status: 401 }
      )
    }

    const personnelId = params.id

    const creditInfo = await getCreditSummary(personnelId)

    return NextResponse.json(creditInfo)
  } catch (error) {
    console.error('Error fetching credit info:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'خطا در دریافت اطلاعات اعتبار' },
      { status: 500 }
    )
  }
}
