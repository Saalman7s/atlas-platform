import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { resolveMobileIdentity } from '@/lib/mobile-auth'
import { db } from '@/lib/db'

const privateHeaders = { 'Cache-Control': 'private, no-store' }

const patchSchema = z.object({
  displayName: z.string().trim().max(80).optional(),
  bio: z.string().max(500).optional(),
  avatarUrl: z.string().url().or(z.literal('')).nullable().optional(),
})

function toMobileProfile(user: {
  id: string
  username: string
  displayName: string | null
  bio: string | null
  avatarUrl: string | null
  phone: string | null
  email: string
  role: string
  createdAt: Date
}) {
  return {
    id: user.id,
    name: user.displayName || user.username,
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    phone: user.phone,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  }
}

const select = {
  id: true,
  username: true,
  displayName: true,
  bio: true,
  avatarUrl: true,
  phone: true,
  email: true,
  role: true,
  createdAt: true,
} as const

export async function GET(request: NextRequest) {
  const identity = await resolveMobileIdentity(request)
  if (!identity) return NextResponse.json({ error: 'ورود لازم است.' }, { status: 401, headers: privateHeaders })

  const user = await db.user.findUnique({ where: { id: identity.userId }, select })
  if (!user) return NextResponse.json({ error: 'حساب کاربری یافت نشد.' }, { status: 404, headers: privateHeaders })

  return NextResponse.json({ profile: toMobileProfile(user) }, { headers: privateHeaders })
}

export async function PATCH(request: NextRequest) {
  const identity = await resolveMobileIdentity(request)
  if (!identity) return NextResponse.json({ error: 'ورود لازم است.' }, { status: 401, headers: privateHeaders })

  const body = await request.json().catch(() => null)
  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'اطلاعات نامعتبر است.' }, { status: 422, headers: privateHeaders })
  }
  const data = parsed.data

  const user = await db.user.update({
    where: { id: identity.userId },
    data: {
      displayName: data.displayName ?? undefined,
      bio: data.bio ?? undefined,
      avatarUrl: data.avatarUrl === '' ? null : data.avatarUrl,
    },
    select,
  })

  return NextResponse.json({ profile: toMobileProfile(user) }, { headers: privateHeaders })
}
