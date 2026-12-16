import { NextRequest, NextResponse } from 'next/server'
import { resolveMobileIdentity } from '@/lib/mobile-auth'
import { getNotificationPreferences, saveNotificationPreferences } from '@/lib/notify-preferences'
import { NOTIFY_EVENT_TYPES } from '@atlas/notify'

const privateHeaders = { 'Cache-Control': 'private, no-store' }

export async function GET(request: NextRequest) {
  const identity = await resolveMobileIdentity(request)
  if (!identity) return NextResponse.json({ error: 'ورود لازم است.' }, { status: 401, headers: privateHeaders })
  const preferences = await getNotificationPreferences(identity.userId)
  return NextResponse.json({ preferences }, { headers: privateHeaders })
}

export async function PATCH(request: NextRequest) {
  const identity = await resolveMobileIdentity(request)
  if (!identity) return NextResponse.json({ error: 'ورود لازم است.' }, { status: 401, headers: privateHeaders })

  const body = await request.json().catch(() => null)
  const channels = body && typeof body === 'object' && !Array.isArray(body) ? body.channels : null
  if (!channels || typeof channels !== 'object' || Array.isArray(channels)) {
    return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 422, headers: privateHeaders })
  }
  const hasKnownKey = NOTIFY_EVENT_TYPES.some((key) => key in (channels as Record<string, unknown>))
  if (!hasKnownKey) {
    return NextResponse.json({ error: 'نوع رویداد معتبر نیست.' }, { status: 422, headers: privateHeaders })
  }

  const preferences = await saveNotificationPreferences(identity.userId, channels)
  return NextResponse.json({ preferences }, { headers: privateHeaders })
}
