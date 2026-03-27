import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@etebar/database'
import { requireRole } from '@/lib/current-user'
import { db } from '@/lib/db'

export async function GET(_: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    await requireRole([Role.SUPER_ADMIN, Role.ADMIN])
    const { key } = await params
    const decodedKey = decodeURIComponent(key)
    const item = await db.systemSetting.findUnique({ where: { key: decodedKey } })
    if (!item) {
      return NextResponse.json({ success: false, error: 'تنظیمات یافت نشد' }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: item })
  } catch (error) {
    const status = error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  try {
    const user = await requireRole([Role.SUPER_ADMIN, Role.ADMIN])
    const { key } = await params
    const decodedKey = decodeURIComponent(key)
    const body = await req.json()
    const value = typeof body.value === 'string' ? body.value : ''

    const item = await db.systemSetting.update({
      where: { key: decodedKey },
      data: { value, updatedBy: user.id },
    })

    return NextResponse.json({ success: true, data: item })
  } catch (error) {
    const status = error instanceof Error && error.message === 'FORBIDDEN' ? 403 : 401
    return NextResponse.json({ success: false, error: 'خطا در بروزرسانی تنظیمات' }, { status })
  }
}
