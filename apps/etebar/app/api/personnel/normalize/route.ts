import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { normalizePersianText } from '@atlas/excel-import'

// فقط فیلدهای متنی آزاد — نه فیلدهای عددی/شناسه‌ای (موبایل، کد ملی و ...) که نباید دست بخورن
const TEXT_FIELDS = [
  'firstName', 'lastName', 'fatherName', 'serialNumber',
  'position', 'workCity', 'bankName', 'address', 'city', 'province',
] as const

/**
 * POST /api/personnel/normalize
 * حروف و ارقام عربی فیلدهای متنی همه‌ی پرسنل سازمان را به معادل فارسی تبدیل می‌کند —
 * برای پاک‌سازی داده‌های وارد‌شده از اکسل‌هایی که با کیبورد عربی تایپ شده بودند.
 */
export async function POST() {
  const session = await getServerSession(authOptions)
  if (!session?.user) return NextResponse.json({ error: 'دسترسی غیرمجاز' }, { status: 401 })

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, organizationId: true },
  })
  if (!user || !['SUPER_ADMIN', 'ADMIN'].includes(user.role)) {
    return NextResponse.json({ error: 'شما دسترسی لازم برای این عملیات را ندارید' }, { status: 403 })
  }
  if (!user.organizationId) {
    return NextResponse.json({ error: 'لطفاً ابتدا سازمان فعال را انتخاب کنید' }, { status: 400 })
  }

  const personnel = await db.personnel.findMany({
    where: { organizationId: user.organizationId, deletedAt: null },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      fatherName: true,
      serialNumber: true,
      position: true,
      workCity: true,
      bankName: true,
      address: true,
      city: true,
      province: true,
    },
  })

  let changedCount = 0
  for (const row of personnel) {
    const updateData: Record<string, string> = {}
    for (const field of TEXT_FIELDS) {
      const value = row[field]
      if (typeof value !== 'string' || !value) continue
      const normalized = normalizePersianText(value)
      if (normalized !== value) updateData[field] = normalized
    }
    if (Object.keys(updateData).length > 0) {
      await db.personnel.update({ where: { id: row.id }, data: updateData })
      changedCount++
    }
  }

  return NextResponse.json({
    success: true,
    data: { totalChecked: personnel.length, changedCount },
  })
}
