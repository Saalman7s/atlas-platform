import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { verifyCurrentPassword } from '@/lib/governance/reauth'
import { assertSocialAdministrator, getSocialAdministrator } from '@/lib/governance/social-admin'
import { markNotificationsRead, notificationInbox } from '@/lib/governance/notifications'
import { activeSocialAccountIds } from '@/lib/governance/social-accounts'
import { governanceResponse } from '@/lib/governance/errors'
import { z } from 'zod'

const privateHeaders = { 'Cache-Control': 'private, no-store' }

async function activeAccount() {
  const session = await getServerSession(authOptions)
  const id = session?.user?.id
  return id && (await activeSocialAccountIds([id])).has(id) ? id : null
}

const mark = z.union([z.strictObject({ all: z.literal(true) }), z.strictObject({ id: z.string().min(1).max(100) })])
const unauthorized = () => NextResponse.json({ error: 'ورود به حساب فعال لازم است.' }, { status: 401, headers: privateHeaders })

export async function GET(request: NextRequest) {
  const userId = await activeAccount()
  if (!userId) return unauthorized()
  const summary = request.nextUrl.searchParams.get('summary') === 'unread'
  return NextResponse.json(await notificationInbox(userId, summary), { headers: privateHeaders })
}

export async function PATCH(request: NextRequest) {
  const userId = await activeAccount()
  if (!userId) return unauthorized()
  const parsed = mark.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'درخواست معتبر نیست.' }, { status: 422, headers: privateHeaders })
  return NextResponse.json({ ok: true, unreadCount: await markNotificationsRead(userId, parsed.data) }, { headers: privateHeaders })
}

export async function DELETE(request: NextRequest) {
  const userId = await activeAccount()
  if (!userId) return unauthorized()
  const params = request.nextUrl.searchParams
  const id = params.get('id')
  const all = params.get('all') === 'true'
  if (!all && !id) return NextResponse.json({ error: 'شناسه لازم است.' }, { status: 400, headers: privateHeaders })

  await db.notification.deleteMany({ where: { userId, ...(all ? {} : { id: id! }) } })
  return NextResponse.json({ ok: true, ...await notificationInbox(userId, true) }, { headers: privateHeaders })
}

const broadcast = z.object({ title: z.string().trim().max(120).optional(), body: z.string().trim().min(1).max(200), reauthPassword: z.unknown().optional() })

export async function POST(req: NextRequest) {
  try {
    const actor = await getSocialAdministrator()
    if (!actor) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: privateHeaders })
    const parsed = broadcast.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: 'متن اعلان معتبر نیست.' }, { status: 422, headers: privateHeaders })
    const { reauthPassword, title, body } = parsed.data
    const proof = await verifyCurrentPassword(actor.id, 'social', reauthPassword)
    const text = title ? `${title}: ${body}` : body
    const count = await db.$transaction(async (tx) => {
      await assertSocialAdministrator(actor.id, tx)
      await proof.assertCurrent({ social: tx })
      const users = await tx.user.findMany({ where: { id: { not: actor.id }, isActive: true, accountStatus: 'active' }, select: { id: true } })
      await tx.notification.createMany({ data: users.map(({ id }) => ({ userId: id, actorId: actor.id, type: 'message', snippet: text.slice(0, 200) })) })
      await tx.governanceAudit.create({ data: { actorId: actor.id, targetId: actor.id, action: 'SOCIAL_BROADCAST', details: { recipients: users.length } } })
      return users.length
    }, { isolationLevel: 'Serializable' })
    return NextResponse.json({ ok: true, count }, { headers: privateHeaders })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'ارسال اعلان انجام نشد.' }, { status: 500, headers: privateHeaders })
  }
}
