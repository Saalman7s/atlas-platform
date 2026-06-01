import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

// GET /api/payroll-columns?contractId=xxx
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const contractId = searchParams.get('contractId')

    if (!contractId) {
      return NextResponse.json({ error: 'contractId is required' }, { status: 400 })
    }

    const columns = await db.payrollColumnConfig.findMany({
      where: { contractId },
      orderBy: { sortOrder: 'asc' },
    })

    return NextResponse.json({ columns })
  } catch (error) {
    console.error('Error fetching payroll columns:', error)
    return NextResponse.json(
      { error: 'Failed to fetch columns' },
      { status: 500 }
    )
  }
}

// POST /api/payroll-columns
const createSchema = z.object({
  contractId: z.string().min(1),
  fieldName: z.string().regex(/^[a-zA-Z][a-zA-Z0-9]*$/, 'Field name must be camelCase alphanumeric'),
  fieldLabel: z.string().min(1),
  category: z.enum(['benefits', 'salaryDeductions', 'additionalBenefits', 'benefitDeductions', 'payment']),
  dataType: z.enum(['number', 'text']).default('number'),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validated = createSchema.parse(body)

    // Check if fieldName already exists for this contract
    const existing = await db.payrollColumnConfig.findUnique({
      where: {
        contractId_fieldName: {
          contractId: validated.contractId,
          fieldName: validated.fieldName,
        },
      },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Field name already exists for this contract' },
        { status: 409 }
      )
    }

    // Get max sortOrder for this contract
    const maxOrder = await db.payrollColumnConfig.aggregate({
      where: { contractId: validated.contractId },
      _max: { sortOrder: true },
    })

    const column = await db.payrollColumnConfig.create({
      data: {
        ...validated,
        isCustom: true,
        isActive: true,
        sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
      },
    })

    return NextResponse.json({ column }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error creating payroll column:', error)
    return NextResponse.json(
      { error: 'Failed to create column' },
      { status: 500 }
    )
  }
}
