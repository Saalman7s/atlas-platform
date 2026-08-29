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

/**
 * فقط ADMIN و SUPER_ADMIN مجازند. در صورت عدم دسترسی یک NextResponse برمی‌گرداند،
 * وگرنه null — الگوی استفاده: const deny = requireAdmin(user); if (deny) return deny
 */
export function requireAdmin(user: ProductsApiUser): ReturnType<typeof jsonError> | null {
  if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    return jsonError('دسترسی ممنوع — این عملیات نیاز به نقش مدیر دارد', 403)
  }
  return null
}

/**
 * فقط SUPER_ADMIN مجاز است.
 */
export function requireSuperAdmin(user: ProductsApiUser): ReturnType<typeof jsonError> | null {
  if (user.role !== 'SUPER_ADMIN') {
    return jsonError('دسترسی ممنوع — این عملیات فقط برای مدیر ارشد است', 403)
  }
  return null
}
