import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { personnelFormSchema } from '@/lib/validations/personnel'
import { getOrgFilter, jsonError, requireOrganizationId, requireSession, toDecimalString } from '@/lib/api-helpers'

function serialize(item: { monthlyLimit: { toString(): string }; currentDebt: { toString(): string } } & Record<string, unknown>) {
  return { ...item, monthlyLimit: toDecimalString(item.monthlyLimit), currentDebt: toDecimalString(item.currentDebt) }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.personnel.findFirst({
    where: { id, organizationId: organizationId ?? undefined, deletedAt: null },
    include: {
      creditRequests: {
        select: { status: true, monthlyLimit: true },
        take: 1,
        orderBy: { createdAt: 'desc' },
      },
    },
  })
  if (!item) return jsonError('پرسنل یافت نشد', 404)
  const latestCredit = item.creditRequests[0]
  const creditStatus = latestCredit?.status ?? null
  const monthlyLimit = latestCredit?.status === 'APPROVED' ? latestCredit.monthlyLimit : item.monthlyLimit
  const { creditRequests: _cr, ...rest } = item
  return NextResponse.json({
    success: true,
    data: { ...serialize({ ...rest, monthlyLimit }), creditStatus },
  })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const parsed = personnelFormSchema.safeParse(await req.json())
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const item = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!item) return jsonError('پرسنل یافت نشد', 404)

  const data = parsed.data
  const updated = await db.personnel.update({
    where: { id },
    data: {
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
    },
  })

  return NextResponse.json({ success: true, data: serialize(updated) })
}

export async function DELETE(_req2: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!item) return jsonError('پرسنل یافت نشد', 404)
  await db.personnel.update({ where: { id }, data: { deletedAt: new Date() } })
  return NextResponse.json({ success: true })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = getOrgFilter(user)
  const { id } = await params

  const item = await db.personnel.findFirst({ where: { id, organizationId: organizationId ?? undefined, deletedAt: null } })
  if (!item) return jsonError('پرسنل یافت نشد', 404)

  const body = await req.json()
  const allowed = ['firstName','lastName','fatherName','birthDate','gender','mobile','phone',
    'email','department','position','employmentType','employmentDate','bankName','bankAccount',
    'shebaNumber','address','postalCode','city','province','status','monthlyLimit','personnelCode']

  const updateData: Record<string, unknown> = {}
  for (const key of allowed) {
    if (key in body) {
      if ((key === 'birthDate' || key === 'employmentDate') && body[key]) {
        updateData[key] = new Date(body[key])
      } else if (key === 'monthlyLimit') {
        updateData[key] = Number(body[key]) || 0
      } else {
        updateData[key] = body[key] === '' ? null : body[key]
      }
    }
  }

  const updated = await db.personnel.update({ where: { id }, data: updateData })
  return NextResponse.json({ success: true, data: serialize(updated) })
}
