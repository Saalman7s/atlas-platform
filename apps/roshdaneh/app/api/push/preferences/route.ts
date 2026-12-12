import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/bonyad/lib/db'

type Prefs = { enabled?: boolean; quietStart?: string; quietEnd?: string }

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const pref = await db.pushUserPreference.findUnique({ where: { userId: session.user.id } })
  return NextResponse.json({ preferences: pref ? { enabled: pref.enabled, quietStart: pref.quietStart ?? undefined, quietEnd: pref.quietEnd ?? undefined } : { enabled: true } })
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const prefs: Prefs = {}
  if (typeof body?.enabled === 'boolean') prefs.enabled = body.enabled
  if (typeof body?.quietStart === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(body.quietStart)) prefs.quietStart = body.quietStart
  if (typeof body?.quietEnd === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(body.quietEnd)) prefs.quietEnd = body.quietEnd

  const existing = await db.pushUserPreference.findUnique({ where: { userId: session.user.id } })
  const merged: Prefs = {
    enabled: prefs.enabled ?? existing?.enabled ?? true,
    quietStart: prefs.quietStart ?? existing?.quietStart ?? undefined,
    quietEnd: prefs.quietEnd ?? existing?.quietEnd ?? undefined,
  }

  await db.pushUserPreference.upsert({
    where: { userId: session.user.id },
    update: { enabled: merged.enabled ?? true, quietStart: merged.quietStart ?? null, quietEnd: merged.quietEnd ?? null },
    create: { userId: session.user.id, enabled: merged.enabled ?? true, quietStart: merged.quietStart ?? null, quietEnd: merged.quietEnd ?? null },
  })

  return NextResponse.json({ preferences: merged })
}