import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

// GET /api/monthly-payroll/[id]/columns - Get visible columns for a monthly payroll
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

    // Get monthly payroll with contract
    const monthlyPayroll = await db.monthlyPayroll.findUnique({
      where: { id },
      include: { contract: true }
    })

    if (!monthlyPayroll) {
      return NextResponse.json({ error: 'Monthly payroll not found' }, { status: 404 })
    }

    // Get all column configs for this contract
    const allColumns = await db.payrollColumnConfig.findMany({
      where: { contractId: monthlyPayroll.contractId },
      orderBy: { sortOrder: 'asc' }
    })

    // Get visibility settings for this monthly payroll
    const visibilitySettings = await db.monthlyPayrollColumnVisibility.findMany({
      where: { monthlyPayrollId: id }
    })

    // Create a map of visibility
    const visibilityMap = new Map(
      visibilitySettings.map(v => [v.columnConfigId, v.isVisible])
    )

    // Merge: if no visibility setting exists, use column's isActive as default
    const columns = allColumns.map(col => ({
      ...col,
      isVisible: visibilityMap.has(col.id) ? visibilityMap.get(col.id) : col.isActive
    }))

    return NextResponse.json({ columns })
  } catch (error) {
    console.error('Error fetching monthly payroll columns:', error)
    return NextResponse.json(
      { error: 'Failed to fetch columns' },
      { status: 500 }
    )
  }
}

// PATCH /api/monthly-payroll/[id]/columns - Update column visibility
const updateSchema = z.object({
  columnConfigId: z.string(),
  isVisible: z.boolean()
})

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
    const validated = updateSchema.parse(body)

    // Check if monthly payroll exists
    const monthlyPayroll = await db.monthlyPayroll.findUnique({
      where: { id }
    })

    if (!monthlyPayroll) {
      return NextResponse.json({ error: 'Monthly payroll not found' }, { status: 404 })
    }

    // Upsert visibility setting
    const visibility = await db.monthlyPayrollColumnVisibility.upsert({
      where: {
        monthlyPayrollId_columnConfigId: {
          monthlyPayrollId: id,
          columnConfigId: validated.columnConfigId
        }
      },
      create: {
        monthlyPayrollId: id,
        columnConfigId: validated.columnConfigId,
        isVisible: validated.isVisible
      },
      update: {
        isVisible: validated.isVisible
      }
    })

    return NextResponse.json({ visibility })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating column visibility:', error)
    return NextResponse.json(
      { error: 'Failed to update visibility' },
      { status: 500 }
    )
  }
}
