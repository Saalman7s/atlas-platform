import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireAuth } from '@/lib/current-user'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth()
  if (user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })
  const { id } = await params
  const body = await req.json()
  const updated = await db.user.update({
    where: { id },
    data: { name: body.name, role: body.role, isActive: body.isActive },
    select: { id: true, name: true, email: true, role: true, isActive: true, createdAt: true },
  })
  return NextResponse.json(updated)
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuth()
  if (user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })
  const { id } = await params
  if (id === user.id) return NextResponse.json({ error: 'امکان حذف حساب خودتان وجود ندارد' }, { status: 400 })
  await db.user.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
