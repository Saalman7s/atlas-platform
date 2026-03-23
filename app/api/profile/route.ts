import { NextResponse } from 'next/server'
import { requireAuth } from '@/lib/current-user'
import { db } from '@/lib/db'

export async function GET() {
  try {
    const user = await requireAuth()
    const profile = await db.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        ...profile,
        createdAt: profile?.createdAt.toISOString() ?? null,
        lastLoginAt: profile?.lastLoginAt?.toISOString() ?? null,
        recentLogins: profile?.lastLoginAt ? [{ date: profile.lastLoginAt.toISOString() }] : [],
      },
    })
  } catch {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 401 })
  }
}
