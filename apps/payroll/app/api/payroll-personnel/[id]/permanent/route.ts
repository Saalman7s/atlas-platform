import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const personnel = await prisma.payrollPersonnel.findUnique({
    where: { id },
    include: { _count: { select: { payrollItems: true } } },
  })

  if (!personnel) return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })
  if (!personnel.deletedAt) {
    return NextResponse.json(
      { error: 'برای حذف قطعی، ابتدا باید پرسنل حذف نرم شده باشد' },
      { status: 400 }
    )
  }
  if (personnel._count.payrollItems > 0) {
    return NextResponse.json(
      { error: 'این پرسنل دارای فیش حقوقی است و قابل حذف قطعی نیست' },
      { status: 409 }
    )
  }

  await prisma.payrollPersonnel.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
