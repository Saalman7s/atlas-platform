// Source: apps/bazaar/app/api/products/_helpers.ts (همان الگو، کپی محلی چون apps/bazaar/lib هنوز api-helpers مشترک ندارد)
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

interface CategoriesApiUser {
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
  return (session?.user as unknown as CategoriesApiUser) ?? null
}

/**
 * محدودهٔ چندمستأجری: SUPER_ADMIN همهٔ سازمان‌ها را می‌بیند (فیلتر null)،
 * بقیهٔ نقش‌ها فقط organizationId خودشان را — این مقدار هرگز از بدنهٔ درخواست خوانده نمی‌شود.
 */
export function getOrgFilter(user: CategoriesApiUser): string | null {
  if (user.role === 'SUPER_ADMIN') return null
  return user.organizationId ?? null
}

export function requireAdmin(user: CategoriesApiUser): ReturnType<typeof jsonError> | null {
  if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
    return jsonError('دسترسی ممنوع — این عملیات نیاز به نقش مدیر دارد', 403)
  }
  return null
}

const SLUG_ASCII_REGEX = /[^a-z0-9]+/g

/**
 * نام‌های فارسی/عربی در اسلاگ باقی نمی‌مانند (فقط ASCII) — دقیقاً الگوی
 * apps/mizban/lib/services/tenant-service.ts چون مسیرهای Next.js با اسلاگ غیرلاتین مشکل دارند.
 */
export function slugify(name: string): string {
  const ascii = name
    .trim()
    .toLowerCase()
    .replace(SLUG_ASCII_REGEX, '-')
    .replace(/^-+|-+$/g, '')

  return ascii || Math.random().toString(36).slice(2, 8)
}
