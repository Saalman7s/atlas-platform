import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

interface AppUser {
  id: string
  name: string
  email: string
  role: string
  organizationId?: string | null
  phone?: string | null
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ success: false, error: message }, { status })
}

export async function requireSession() {
  const session = await getServerSession(authOptions)
  return (session?.user as unknown as AppUser) ?? null
}

/**
 * Returns the organizationId filter for DB queries.
 * - SUPER_ADMIN: returns null (no filter — can see all tenants)
 * - Other roles: returns their organizationId (required)
 */
export function getOrgFilter(user: { role: string; organizationId?: string | null }): string | null {
  if (user.role === 'SUPER_ADMIN') return null
  return user.organizationId ?? null
}

/**
 * Requires an organizationId (for non-SUPER_ADMIN routes that must be scoped).
 * Returns the id or null if missing.
 */
export function requireOrganizationId(user: { role: string; organizationId?: string | null }): string | null {
  if (user.role === 'SUPER_ADMIN') return user.organizationId ?? null
  return user.organizationId ?? null
}

export function toDecimalString(value: { toString(): string } | null | undefined) {
  return value == null ? null : value.toString()
}

/** IP کلاینت برای rate-limit احراز هویت (IDENTITY_VERIFICATION.md §۷.۲) و لاگ `IdentityCheck` */
export function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || null
}
