import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'

export async function PATCH(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params

    const notification = await db.notification.findFirst({
      where: { id, userId: user.id },
    })
    if (!notification) {
      return NextResponse.json({ success: false, error: 'اعلان یافت نشد' }, { status: 404 })
    }

    const updated = await db.notification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    })

    return NextResponse.json({
      success: true,
      data: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        readAt: updated.readAt?.toISOString() ?? null,
      },
    })
  } catch {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireAuth()
    const { id } = await params

    const notification = await db.notification.findFirst({
      where: { id, userId: user.id },
    })
    if (!notification) {
      return NextResponse.json({ success: false, error: 'اعلان یافت نشد' }, { status: 404 })
    }

    await db.notification.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
  }
}
