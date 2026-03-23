import { NextRequest, NextResponse } from 'next/server'
import { NotificationPriority, NotificationType } from '@prisma/client'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'
import { createNotificationSchema } from '@/lib/validations/notification'

function getDateRange(range: string) {
  const now = new Date()
  if (range === 'today') {
    return { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) }
  }
  if (range === 'week') {
    return { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) }
  }
  if (range === 'month') {
    return { gte: new Date(now.getFullYear(), now.getMonth(), 1) }
  }
  return undefined
}

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth()
    const { searchParams } = new URL(req.url)
    const page = Math.max(1, Number(searchParams.get('page') ?? '1'))
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') ?? '10')))
    const type = searchParams.get('type') ?? ''
    const priority = searchParams.get('priority') ?? ''
    const status = searchParams.get('status') ?? 'all'
    const range = searchParams.get('range') ?? 'all'

    const where: {
      userId: string
      type?: NotificationType
      priority?: NotificationPriority
      isRead?: boolean
      createdAt?: { gte: Date }
    } = { userId: user.id }

    if (type) where.type = type as NotificationType
    if (priority) where.priority = priority as NotificationPriority
    if (status === 'read') where.isRead = true
    if (status === 'unread') where.isRead = false
    const dateRange = getDateRange(range)
    if (dateRange) where.createdAt = dateRange

    const [items, total] = await Promise.all([
      db.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.notification.count({ where }),
    ])

    return NextResponse.json({
      success: true,
      data: {
        items: items.map((item) => ({
          ...item,
          createdAt: item.createdAt.toISOString(),
          readAt: item.readAt?.toISOString() ?? null,
        })),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
    })
  } catch {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth()
    const body = await req.json()
    const validated = createNotificationSchema.parse(body)
    const notification = await db.notification.create({
      data: {
        type: validated.type,
        title: validated.title,
        message: validated.message,
        priority: validated.priority,
        link: validated.link || null,
        userId: validated.userId ?? user.id,
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        ...notification,
        createdAt: notification.createdAt.toISOString(),
        readAt: notification.readAt?.toISOString() ?? null,
      },
    }, { status: 201 })
  } catch (error) {
    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json({ success: false, error: 'اطلاعات اعلان نامعتبر است' }, { status: 400 })
    }
    return NextResponse.json({ success: false, error: 'خطای سرور' }, { status: 500 })
  }
}
