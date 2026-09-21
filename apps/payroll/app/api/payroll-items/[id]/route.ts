import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db as prisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    const item = await prisma.payrollItem.findUnique({
      where: { id },
      include: {
        personnel: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            personnelCode: true,
            nationalCode: true,
          },
        },
        monthlyPayroll: {
          select: {
            id: true,
            month: true,
            year: true,
            importMethod: true,
            contract: {
              select: {
                id: true,
                name: true,
                city: true,
                contractNumber: true,
                province: true,
              }
            }
          }
        }
      }
    })

    if (!item) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    return NextResponse.json({ data: item })
  } catch (error) {
    console.error('Fetch payroll item error:', error)
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    const item = await prisma.payrollItem.update({
      where: { id },
      data: body
    })

    return NextResponse.json({ data: item })
  } catch (error) {
    console.error('Update payroll item error:', error)
    return NextResponse.json({ error: 'Failed to update' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params

    const item = await prisma.payrollItem.findUnique({
      where: { id },
      select: { monthlyPayroll: { select: { status: true } } },
    })

    if (!item) {
      return NextResponse.json({ error: 'فیش حقوقی یافت نشد' }, { status: 404 })
    }

    if (item.monthlyPayroll.status !== 'draft') {
      return NextResponse.json({ error: 'حذف فیش فقط در وضعیت پیش‌نویس امکان‌پذیر است' }, { status: 400 })
    }

    await prisma.payrollItem.delete({ where: { id } })

    return NextResponse.json({ success: true, message: 'فیش حقوقی حذف شد' })
  } catch (error) {
    console.error('Delete payroll item error:', error)
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
  }
}
