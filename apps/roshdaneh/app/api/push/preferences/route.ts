import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

type Prefs = { enabled?: boolean; quietStart?: string; quietEnd?: string }

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { profileData: true } })
  const pd = (user?.profileData && typeof user.profileData === 'object' && !Array.isArray(user.profileData)) ? (user.profileData as Record<string, unknown>) : {}
  return NextResponse.json({ preferences: (pd.pushPreferences as Prefs) ?? { enabled: true } })
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const prefs: Prefs = {}
  if (typeof body?.enabled === 'boolean') prefs.enabled = body.enabled
  if (typeof body?.quietStart === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(body.quietStart)) prefs.quietStart = body.quietStart
  if (typeof body?.quietEnd === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(body.quietEnd)) prefs.quietEnd = body.quietEnd

  const user = await db.user.findUnique({ where: { id: session.user.id }, select: { profileData: true } })
  const pd = (user?.profileData && typeof user.profileData === 'object' && !Array.isArray(user.profileData)) ? (user.profileData as Record<string, unknown>) : {}
  const merged = { ...pd, pushPreferences: { ...(pd.pushPreferences as Prefs | undefined), ...prefs } }

  await db.user.update({ where: { id: session.user.id }, data: { profileData: merged } })
  return NextResponse.json({ preferences: merged.pushPreferences })
}
