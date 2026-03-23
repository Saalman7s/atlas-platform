import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { z } from 'zod'

const createSchema = z.object({
  name: z.string().min(2, 'نام حداقل ۲ کاراکتر'),
  code: z.string().min(2, 'کد حداقل ۲ کاراکتر'),
  ownerName: z.string().optional(),
  category: z.string().min(1, 'دسته‌بندی الزامی است'),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  province: z.string().optional(),
  commissionRate: z.number().min(0).max(100).optional(),
})

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')))
  const search = searchParams.get('search') || ''
  const isActive = searchParams.get('isActive')
  const category = searchParams.get('category') || ''
  const skip = (page - 1) * limit

  const where: Record<string, unknown> = {}
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { code: { contains: search, mode: 'insensitive' } },
      { ownerName: { contains: search, mode: 'insensitive' } },
    ]
  }
  if (isActive !== null && isActive !== '') where.isActive = isActive === 'true'
  if (category) where.category = category

  const [items, total] = await Promise.all([
    db.supplier.findMany({
      where,
      include: { _count: { select: { credits: true } } },
      orderBy: { name: 'asc' },
      skip,
      take: limit,
    }),
    db.supplier.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      items,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const validated = createSchema.parse(body)

    const existing = await db.supplier.findUnique({ where: { code: validated.code } })
    if (existing) return NextResponse.json({ success: false, error: 'کد فروشگاه تکراری است' }, { status: 409 })

    const supplier = await db.supplier.create({ data: validated })
    return NextResponse.json({ success: true, data: supplier, message: 'فروشگاه ثبت شد' }, { status: 201 })
  } catch (e: unknown) {
    if (e instanceof z.ZodError) return NextResponse.json({ success: false, error: 'اطلاعات نامعتبر', details: (e as any).errors }, { status: 400 })
    return NextResponse.json({ success: false, error: 'خطا در ثبت فروشگاه' }, { status: 500 })
  }
}
