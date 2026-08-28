// Source: apps/bazaar/app/api/brands/_helpers.ts (همان الگو، کپی محلی — هر مسیر API مستقل می‌ماند)
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

interface ExhibitionsApiUser {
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
  return (session?.user as unknown as ExhibitionsApiUser) ?? null
}
