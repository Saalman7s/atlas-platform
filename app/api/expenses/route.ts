import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

const schema = z.object({
  title: z.string().min(2),
  amount: z.number().min(1),
  category: z.enum(['ADVERTISING', 'OFFICE', 'SALARY', 'RENT', 'UTILITIES', 'TRANSPORTATION', 'SUPPLIES', 'MAINTENANCE', 'INSURANCE', 'TAX', 'OTHER']),
  expenseDate: z.string().min(1),
  description: z.string().optional().or(z.literal('')),
  receiptNumber: z.string().optional().or(z.literal('')),
  supplierId: z.string().optional().or(z.literal('')),
  contractId: z.string().optional().or(z.literal('')),
})

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const items = await db.expense.findMany({ where: { ...(organizationId ? { organizationId } : {}) }, orderBy: { expenseDate: 'desc' }, include: { supplier: true, contract: true } })
  return NextResponse.json({ success: true, data: items.map((item) => ({ ...item, amount: toDecimalString(item.amount) })) })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  const parsed = schema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const created = await db.expense.create({
    data: {
      organizationId,
      title: data.title,
      amount: data.amount,
      category: data.category,
      expenseDate: new Date(data.expenseDate),
      description: data.description || null,
      receiptNumber: data.receiptNumber || null,
      supplierId: data.supplierId || null,
      contractId: data.contractId || null,
      createdById: user.id,
    },
  })

  return NextResponse.json({ success: true, data: { ...created, amount: toDecimalString(created.amount) } }, { status: 201 })
}
