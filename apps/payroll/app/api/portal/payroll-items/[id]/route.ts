import { NextRequest, NextResponse } from 'next/server'
import { db as prisma } from '@/lib/db'
import { getPersonnelSession } from '@/lib/auth-personnel'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getPersonnelSession(request)
    if (!session) {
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

    // Verify that this payroll item belongs to the logged-in personnel
    if (item.personnelId !== session.personnelId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json({ data: item })
  } catch (error) {
    console.error('Fetch payroll item error:', error)
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500 })
  }
}
