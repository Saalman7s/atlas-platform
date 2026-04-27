import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const contract = await prisma.payrollContract.findUnique({
    where: { id },
    include: {
      managerUser: { select: { id: true, name: true, email: true } },
      _count: { select: { personnel: true, monthlyPayrolls: true } },
    },
  })

  if (!contract) return NextResponse.json({ error: 'پیمان یافت نشد' }, { status: 404 })
  return NextResponse.json({ success: true, data: contract })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()

  const contract = await prisma.payrollContract.update({
    where: { id },
    data: {
      ...(body.name && { name: body.name }),
      ...(body.contractNumber !== undefined && { contractNumber: body.contractNumber }),
      ...(body.province !== undefined && { province: body.province }),
      ...(body.city && { city: body.city }),
      ...(body.startDate && { startDate: new Date(body.startDate) }),
      ...(body.endDate !== undefined && { endDate: body.endDate ? new Date(body.endDate) : null }),
      ...(body.managerUserId !== undefined && { managerUserId: body.managerUserId }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
    },
  })

  return NextResponse.json({ success: true, data: contract })
}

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
  await prisma.payrollContract.update({ where: { id }, data: { isActive: false } })
  return NextResponse.json({ success: true })
}
