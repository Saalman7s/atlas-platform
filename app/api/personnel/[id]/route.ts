import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { personnelFormSchema } from '@/lib/validations/personnel'

function errRes(msg: string, status = 400) {
  return NextResponse.json({ success: false, error: msg }, { status })
}

function serialize(p: any) {
  return { ...p, maxCredit: p.maxCredit?.toString(), usedCredit: p.usedCredit?.toString() }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const { id } = await params
  const personnel = await db.personnel.findFirst({
    where: { id, deletedAt: null },
    include: {
      organization: { select: { id: true, name: true, code: true } },
      credits: { select: { id: true, creditNumber: true, totalAmount: true, status: true, createdAt: true }, take: 10 },
    },
  })
  if (!personnel) return errRes('پرسنل یافت نشد', 404)

  return NextResponse.json({ success: true, data: serialize(personnel) })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)

  const { id } = await params
  const existing = await db.personnel.findFirst({ where: { id, deletedAt: null } })
  if (!existing) return errRes('پرسنل یافت نشد', 404)

  const body = await req.json()
  const parsed = personnelFormSchema.safeParse(body)
  if (!parsed.success) return errRes(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const data = parsed.data
  const [codeConflict, mobileConflict] = await Promise.all([
    data.personnelCode !== existing.personnelCode
      ? db.personnel.findFirst({ where: { personnelCode: data.personnelCode, deletedAt: null, NOT: { id } } })
      : null,
    data.mobile !== existing.mobile
      ? db.personnel.findFirst({ where: { mobile: data.mobile, deletedAt: null, NOT: { id } } })
      : null,
  ])
  if (codeConflict) return errRes('این کد پرسنلی قبلاً ثبت شده است')
  if (mobileConflict) return errRes('این شماره موبایل قبلاً ثبت شده است')

  const updated = await db.personnel.update({
    where: { id },
    data: {
      personnelCode: data.personnelCode,
      nationalCode: data.nationalCode,
      firstName: data.firstName,
      lastName: data.lastName,
      fatherName: data.fatherName || null,
      birthDate: data.birthDate ? new Date(data.birthDate) : null,
      gender: data.gender as any,
      mobile: data.mobile,
      phone: data.phone || null,
      email: data.email || null,
      department: data.department || null,
      position: data.position || null,
      employmentType: data.employmentType as any,
      employmentDate: data.employmentDate ? new Date(data.employmentDate) : null,
      bankName: data.bankName || null,
      bankAccount: data.bankAccount || null,
      shebaNumber: data.shebaNumber || null,
      address: data.address || null,
      postalCode: data.postalCode || null,
      city: data.city || null,
      province: data.province || null,
      status: data.status as any,
      maxCredit: data.maxCreditAmount,
    },
  })

  return NextResponse.json({ success: true, data: serialize(updated) })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return errRes('دسترسی غیرمجاز', 401)
  if (!['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) return errRes('دسترسی غیرمجاز', 403)

  const { id } = await params
  const existing = await db.personnel.findFirst({ where: { id, deletedAt: null } })
  if (!existing) return errRes('پرسنل یافت نشد', 404)

  await db.personnel.update({ where: { id }, data: { deletedAt: new Date() } })
  return NextResponse.json({ success: true, message: 'پرسنل با موفقیت حذف شد' })
}
