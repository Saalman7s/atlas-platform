// Source: apps/etebar/app/api/users/[id]/route.ts, adapted for barname User model (+ isLocked toggle)
import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { getCarrierId, scoped } from '@/lib/server/tenant'
import { logActivity } from '@/lib/server/activity-log'
import type { Role } from '@prisma/barname-client'

const BRANCH_REQUIRED_ROLES: Role[] = ['CITY_AGENT', 'ISSUER']

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(authOptions)
  const role = user?.role as Role | undefined
  if (!user || role !== 'SYSTEM_ADMIN') {
    return NextResponse.json({ error: 'دسترسی ندارید' }, { status: 403 })
  }
  const carrierId = getCarrierId({ carrierId: user.organizationId })
  const { id } = await params

  const existing = await db.user.findFirst({ where: scoped(carrierId, { id }) })
  if (!existing) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 })
  if (id === user.id) return NextResponse.json({ error: 'ویرایش حساب خودتان از این طریق مجاز نیست' }, { status: 400 })

  const body = await req.json()
  const name = body.name !== undefined ? (body.name as string).trim() : existing.name
  const newRole = (body.role as Role | undefined) ?? existing.role
  const branchId = body.branchId !== undefined ? (body.branchId as string | null) : existing.branchId
  // isLocked toggle: explicit boolean in body
  const isLocked = body.isLocked !== undefined ? Boolean(body.isLocked) : existing.isLocked

  if (!name) return NextResponse.json({ error: 'نام الزامی است', field: 'name' }, { status: 400 })

  if (BRANCH_REQUIRED_ROLES.includes(newRole) && !branchId) {
    return NextResponse.json({ error: 'برای این نقش انتخاب شعبه الزامی است', field: 'branchId' }, { status: 400 })
  }

  if (branchId) {
    const branch = await db.branch.findFirst({ where: scoped(carrierId, { id: branchId }) })
    if (!branch) return NextResponse.json({ error: 'شعبه معتبر نیست', field: 'branchId' }, { status: 400 })
  }

  // Password reset if provided
  let hashedPassword: string | undefined
  if (body.password) {
    if ((body.password as string).length < 6) {
      return NextResponse.json({ error: 'رمز عبور باید حداقل ۶ کاراکتر باشد', field: 'password' }, { status: 400 })
    }
    const bcrypt = await import('bcryptjs')
    hashedPassword = await bcrypt.hash(body.password as string, 10)
  }

  const updated = await db.$transaction(async (tx) => {
    const result = await tx.user.update({
      where: { id },
      data: { name, role: newRole, branchId, isLocked, ...(hashedPassword ? { password: hashedPassword } : {}) },
      select: { id: true, name: true, phone: true, role: true, isLocked: true, branchId: true, carrierId: true, createdAt: true },
    })

    const changes: string[] = []
    if (name !== existing.name) changes.push(`نام: ${name}`)
    if (newRole !== existing.role) changes.push(`نقش: ${newRole}`)
    if (isLocked !== existing.isLocked) changes.push(isLocked ? 'قفل شد' : 'قفل برداشته شد')
    if (hashedPassword) changes.push('رمز عبور تغییر کرد')

    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'UPDATE',
      entity: 'User',
      entityId: id,
      description: `ویرایش کاربر ${existing.name}: ${changes.join('، ') || 'بدون تغییر'}`,
      carrierId,
    })
    return result
  })

  return NextResponse.json(updated)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser(authOptions)
  const role = user?.role as Role | undefined
  if (!user || role !== 'SYSTEM_ADMIN') {
    return NextResponse.json({ error: 'دسترسی ندارید' }, { status: 403 })
  }
  const carrierId = getCarrierId({ carrierId: user.organizationId })
  const { id } = await params

  if (id === user.id) return NextResponse.json({ error: 'امکان حذف حساب خودتان وجود ندارد' }, { status: 400 })

  const existing = await db.user.findFirst({ where: scoped(carrierId, { id }), select: { id: true, name: true } })
  if (!existing) return NextResponse.json({ error: 'کاربر یافت نشد' }, { status: 404 })

  await db.$transaction(async (tx) => {
    await tx.user.delete({ where: { id } })
    await logActivity(tx, {
      userId: user.id,
      userEmail: user.email ?? user.phone ?? user.id,
      action: 'DELETE',
      entity: 'User',
      entityId: id,
      description: `حذف کاربر: ${existing.name}`,
      carrierId,
    })
  })

  return NextResponse.json({ success: true })
}
