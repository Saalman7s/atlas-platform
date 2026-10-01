// Source: apps/etebar/app/api/users/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@atlas/auth'
import { authOptions } from '@/lib/auth'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth(authOptions)
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })

  const { id } = await params
  const body = await req.json()

  const updateData: Record<string, unknown> = {
    name: body.name,
    role: body.role,
    isActive: body.isActive,
  }

  // رمز عبور اختیاری است — اگر فرستاده نشد هش فعلی دست نخورده باقی می‌ماند
  if (body.password !== undefined && body.password !== '') {
    if (body.password.length < 12) {
      return NextResponse.json({ error: 'رمز عبور باید حداقل ۱۲ کاراکتر باشد' }, { status: 400 })
    }
    const bcrypt = await import('bcryptjs')
    updateData.password = await bcrypt.hash(body.password, 10)
  }

  const updated = await db.user.update({
    where: { id },
    data: updateData,
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  })
  return NextResponse.json(updated)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth(authOptions)
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })

  const { id } = await params
  if (id === user.id) return NextResponse.json({ error: 'امکان حذف حساب خودتان وجود ندارد' }, { status: 400 })

  await db.user.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
