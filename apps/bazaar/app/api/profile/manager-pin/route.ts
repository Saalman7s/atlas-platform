// فاز ۲۷ کارت ۳۰ (Q41=ب+ج، Q41-ب ۱الف ۲الف ۳الف): «کد عبور مدیریت» — تعیین/تغییر/حذف
// در پروفایل خودِ مدیر. الگو کپی از app/api/profile/password/route.ts («کاربر رمز
// فعلی را می‌دهد، bcrypt.compare، bcrypt.hash با cost ۱۰، db.user.update») — عمداً
// همان ضمانت: بی رمز حساب درست، هیچ نشست بازی نمی‌تواند PIN را عوض کند.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireSession } from '@/lib/api-helpers'
import { isValidPinFormat, rejectWeakPin } from '@/lib/manager-pin/pin-policy'
import { comparePin, hashPin } from '@/lib/manager-pin/hash'

const putSchema = z.object({
  currentPassword: z.string().min(1, 'رمز فعلی الزامی است'),
  pin: z.string().min(1, 'کد عبور الزامی است'),
  pinLength: z.union([z.literal(4), z.literal(6)], { message: 'طول کد عبور باید ۴ یا ۶ باشد' }),
})

const deleteSchema = z.object({
  currentPassword: z.string().min(1, 'رمز فعلی الزامی است'),
})

/** نقش مدیر — ADMIN یا SUPER_ADMIN، همان دو نقشی که requireAdmin اجازه می‌دهد. */
const MANAGER_ROLES = ['ADMIN', 'SUPER_ADMIN'] as const

export async function GET() {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: {
      role: true,
      organizationId: true,
      managerPinHash: true,
      managerPinLength: true,
      managerPinSetAt: true,
      organization: { select: { featureTracing: true } },
    },
  })
  if (!dbUser) return jsonError('کاربر یافت نشد', 404)

  const canSetPin =
    (MANAGER_ROLES as readonly string[]).includes(dbUser.role) && dbUser.organizationId != null

  // 🔴 هرگز خودِ هش را برنگردان — فقط مشتق‌های بی‌خطر. managerPinSetAt مشکلی ندارد،
  // فقط لحظهٔ تعیین است، نه رمز. UI «تعیین‌شده در <تاریخ>» را از همین می‌سازد.
  return NextResponse.json({
    hasPin: dbUser.managerPinHash != null,
    pinLength: dbUser.managerPinLength ?? null,
    managerPinSetAt: dbUser.managerPinSetAt ?? null,
    featureTracing: dbUser.organization?.featureTracing ?? false,
    canSetPin,
  })
}

export async function PUT(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = putSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { id: true, password: true, organizationId: true },
  })
  if (!dbUser) return jsonError('کاربر یافت نشد', 404)

  const bcrypt = await import('bcryptjs')
  const passwordMatch = await bcrypt.compare(parsed.data.currentPassword, dbUser.password)
  if (!passwordMatch) return jsonError('رمز فعلی اشتباه است', 400)

  // 🔴 کاربر با organizationId = NULL (سوپرادمین سکویی) PIN نمی‌گذارد — بی سازمان
  // دامنهٔ یکتایی وجود ندارد (Q41-ب «یکتا در سازمان»).
  if (!dbUser.organizationId) {
    return jsonError('کاربر بدون سازمان نمی‌تواند کد عبور مدیریت تعیین کند', 422)
  }

  const format = isValidPinFormat(parsed.data.pin)
  if (!format.ok) return jsonError(format.error, 422)
  if (format.length !== parsed.data.pinLength) {
    return jsonError('طول کد عبور با مقدار انتخابی هم‌خوان نیست', 422)
  }

  const weak = rejectWeakPin(format.pin)
  if (!weak.ok) return jsonError(weak.error, 422)

  // 🔴 یکتایی در سازمان را فقط اپ می‌تواند بسازد — هش bcrypt نمک‌دار است، @@unique
  // دیتابیسی ممکن نیست. همهٔ مدیرهای فعال همین سازمان (غیر از خودش) با PIN تعیین‌شده
  // را بگیر و PIN تازه را با هرکدام بسنج؛ نام مدیر دیگر لو نمی‌رود.
  const orgManagers = await db.user.findMany({
    where: {
      organizationId: dbUser.organizationId,
      role: { in: [...MANAGER_ROLES] },
      isActive: true,
      managerPinHash: { not: null },
      id: { not: dbUser.id },
    },
    select: { managerPinHash: true },
  })

  for (const manager of orgManagers) {
    if (manager.managerPinHash && (await comparePin(format.pin, manager.managerPinHash))) {
      return jsonError('این کد قبلاً توسط مدیر دیگری در این سازمان انتخاب شده است؛ کد دیگری بگذارید', 422)
    }
  }

  const hashed = await hashPin(format.pin)
  await db.user.update({
    where: { id: dbUser.id },
    data: { managerPinHash: hashed, managerPinLength: format.length, managerPinSetAt: new Date() },
  })

  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = deleteSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const dbUser = await db.user.findUnique({
    where: { id: user.id },
    select: { id: true, password: true },
  })
  if (!dbUser) return jsonError('کاربر یافت نشد', 404)

  const bcrypt = await import('bcryptjs')
  const passwordMatch = await bcrypt.compare(parsed.data.currentPassword, dbUser.password)
  if (!passwordMatch) return jsonError('رمز فعلی اشتباه است', 400)

  await db.user.update({
    where: { id: dbUser.id },
    data: { managerPinHash: null, managerPinLength: null, managerPinSetAt: null },
  })

  return NextResponse.json({ success: true })
}
