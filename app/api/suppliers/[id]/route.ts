import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  ownerName: z.string().optional(),
  category: z.string().optional(),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
  isActive: z.boolean().optional(),
  commissionRate: z.number().min(0).max(100).optional(),
})

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const supplier = await db.supplier.findUnique({
    where: { id },
    include: { _count: { select: { credits: true } }, ads: { orderBy: { startDate: 'desc' }, take: 5 } },
  })
  if (!supplier) return NextResponse.json({ success: false, error: 'یافت نشد' }, { status: 404 })

  return NextResponse.json({ success: true, data: supplier })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  try {
    const body = await req.json()
    const validated = updateSchema.parse(body)
    const supplier = await db.supplier.update({ where: { id }, data: validated })
    return NextResponse.json({ success: true, data: supplier, message: 'فروشگاه بروزرسانی شد' })
  } catch (e: unknown) {
    if (e instanceof z.ZodError) return NextResponse.json({ success: false, error: 'اطلاعات نامعتبر' }, { status: 400 })
    return NextResponse.json({ success: false, error: 'خطا در بروزرسانی' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  const creditCount = await db.credit.count({ where: { supplierId: id } })
  if (creditCount > 0) {
    return NextResponse.json({ success: false, error: 'این فروشگاه دارای اعتبارات مرتبط است' }, { status: 409 })
  }

  await db.supplier.delete({ where: { id } })
  return NextResponse.json({ success: true, message: 'فروشگاه حذف شد' })
}
