import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function PATCH(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const personnel = await prisma.payrollPersonnel.findUnique({ where: { id } })

  if (!personnel) return NextResponse.json({ error: 'پرسنل یافت نشد' }, { status: 404 })
  if (!personnel.deletedAt) return NextResponse.json({ error: 'این پرسنل حذف نشده است' }, { status: 400 })

  const [conflictingNational, conflictingMobile] = await Promise.all([
    prisma.payrollPersonnel.findFirst({
      where: { nationalCode: personnel.nationalCode, deletedAt: null, id: { not: id } },
    }),
    personnel.mobile
      ? prisma.payrollPersonnel.findFirst({
          where: { mobile: personnel.mobile, deletedAt: null, id: { not: id } },
        })
      : Promise.resolve(null),
  ])

  if (conflictingNational) {
    return NextResponse.json(
      { error: 'کد ملی این پرسنل هم‌اکنون توسط یک پرسنل فعال دیگر استفاده می‌شود' },
      { status: 409 }
    )
  }
  if (conflictingMobile) {
    return NextResponse.json(
      { error: 'شماره موبایل این پرسنل هم‌اکنون توسط یک پرسنل فعال دیگر استفاده می‌شود' },
      { status: 409 }
    )
  }

  const restored = await prisma.payrollPersonnel.update({
    where: { id },
    data: { deletedAt: null, isActive: true },
  })

  return NextResponse.json({ success: true, data: restored })
}
