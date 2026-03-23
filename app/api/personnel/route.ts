import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { personnelFormSchema } from '@/lib/validations/personnel'
import { jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

function serializePersonnel(item: {
  monthlyLimit: { toString(): string }
  currentDebt: { toString(): string }
} & Record<string, unknown>) {
  return {
    ...item,
    monthlyLimit: toDecimalString(item.monthlyLimit),
    currentDebt: toDecimalString(item.currentDebt),
  }
}

export async function GET(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const search = req.nextUrl.searchParams.get('search') ?? ''
  const items = await db.personnel.findMany({
    where: {
      organizationId,
      deletedAt: null,
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: 'insensitive' } },
              { lastName: { contains: search, mode: 'insensitive' } },
              { personnelCode: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
  })

  return NextResponse.json({ success: true, data: items.map(serializePersonnel) })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = requireOrganizationId(user)
  if (!organizationId) return jsonError('سازمان مشخص نشده', 400)

  const parsed = personnelFormSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const created = await db.personnel.create({
    data: {
      organizationId,
      personnelCode: data.personnelCode,
      nationalCode: data.nationalCode,
      firstName: data.firstName,
      lastName: data.lastName,
      fatherName: data.fatherName || null,
      birthDate: data.birthDate ? new Date(data.birthDate) : null,
      gender: data.gender,
      mobile: data.mobile,
      phone: data.phone || null,
      email: data.email || null,
      department: data.department || null,
      position: data.position || null,
      employmentType: data.employmentType,
      employmentDate: data.employmentDate ? new Date(data.employmentDate) : null,
      bankName: data.bankName || null,
      bankAccount: data.bankAccount || null,
      shebaNumber: data.shebaNumber || null,
      address: data.address || null,
      postalCode: data.postalCode || null,
      city: data.city || null,
      province: data.province || null,
      status: data.status,
      monthlyLimit: data.maxCreditAmount,
      createdById: user.id,
    },
  })

  return NextResponse.json({ success: true, data: serializePersonnel(created) }, { status: 201 })
}
