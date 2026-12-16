import { NextRequest, NextResponse } from 'next/server'
import { resolveMobileIdentity } from '@/lib/mobile-auth'
import { notificationInbox, markNotificationsRead } from '@/lib/governance/notifications'

const privateHeaders = { 'Cache-Control': 'private, no-store' }

export async function GET(request: NextRequest) {
  const identity = await resolveMobileIdentity(request)
  if (!identity) return NextResponse.json({ error: 'ورود لازم است.' }, { status: 401, headers: privateHeaders })
  const summary = request.nextUrl.searchParams.get('summary') === 'unread'
  return NextResponse.json(await notificationInbox(identity.userId, summary), { headers: privateHeaders })
}

export async function PATCH(request: NextRequest) {
  const identity = await resolveMobileIdentity(request)
  if (!identity) return NextResponse.json({ error: 'ورود لازم است.' }, { status: 401, headers: privateHeaders })
  const body = await request.json().catch(() => null)
  const target = body?.all === true ? { all: true as const } : body?.id ? { id: String(body.id) } : null
  if (!target) return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 422, headers: privateHeaders })
  return NextResponse.json({ ok: true, unreadCount: await markNotificationsRead(identity.userId, target) }, { headers: privateHeaders })
}
