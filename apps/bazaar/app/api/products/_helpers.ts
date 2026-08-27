// Source: apps/etebar/lib/api-helpers.ts (نسخه‌ی محلی — apps/bazaar/lib هنوز ساخته نشده، خارج از مالکیت این نشست)
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

interface ProductsApiUser {
  id: string
  name: string
  email: string
  role: string
  organizationId?: string | null
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status })
}

export async function requireSession() {
  const session = await getServerSession(authOptions)
  return (session?.user as unknown as ProductsApiUser) ?? null
}

/**
 * محدودهٔ چندمستأجری: SUPER_ADMIN همهٔ سازمان‌ها را می‌بیند (فیلتر null)،
 * بقیهٔ نقش‌ها فقط organizationId خودشان را — این مقدار هرگز از بدنهٔ درخواست خوانده نمی‌شود.
 */
export function getOrgFilter(user: ProductsApiUser): string | null {
  if (user.role === 'SUPER_ADMIN') return null
  return user.organizationId ?? null
}
