import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'
import { Prisma } from '@prisma/payroll-client'

// PATCH /api/payroll-columns/[id]
const updateSchema = z.object({
  fieldLabel: z.string().min(1).optional(),
  category: z.enum(['benefits', 'salaryDeductions', 'additionalBenefits', 'benefitDeductions', 'payment']).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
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

    // Check if column exists
    const existing = await db.payrollColumnConfig.findUnique({
      where: { id },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Column not found' }, { status: 404 })
    }

    const column = await db.payrollColumnConfig.update({
      where: { id },
      data: validated,
    })

    return NextResponse.json({ column })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating payroll column:', error)
    return NextResponse.json(
      { error: 'Failed to update column' },
      { status: 500 }
    )
  }
}

// DELETE /api/payroll-columns/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id } = await params

    // Check if column exists
    const existing = await db.payrollColumnConfig.findUnique({
      where: { id },
    })

    if (!existing) {
      return NextResponse.json({ error: 'Column not found' }, { status: 404 })
    }

    // Only allow deletion of custom columns
    if (!existing.isCustom) {
      return NextResponse.json(
        { error: 'Cannot delete system columns. You can only deactivate them.' },
        { status: 400 }
      )
    }

    // Check if any payroll items have data in this custom field (stored in metadata)
    const itemsWithData = await db.payrollItem.findFirst({
      where: {
        AND: [
          { metadata: { not: Prisma.DbNull } },
          {
            metadata: {
              path: [existing.fieldName],
              not: Prisma.JsonNull
            }
          }
        ]
      }
    })

    if (itemsWithData) {
      return NextResponse.json(
        { error: 'Cannot delete column. Data exists in payroll records. Please deactivate instead.' },
        { status: 400 }
      )
    }

    // Hard delete the custom column
    await db.payrollColumnConfig.delete({
      where: { id }
    })

    return NextResponse.json({ success: true, message: 'Column deleted successfully' })
  } catch (error) {
    console.error('Error deleting payroll column:', error)
    return NextResponse.json(
      { error: 'Failed to delete column' },
      { status: 500 }
    )
  }
}
