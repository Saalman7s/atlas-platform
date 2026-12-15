import { z } from 'zod'
import { db } from '@/lib/db'
import { access, actor, ChatError } from '@/lib/messaging/access'
import { handle, json } from '@/lib/messaging/http'
import { history, identifier, markRead, send, sendInput } from '@/lib/messaging/messages'
import { changeMember, patchRoom } from '@/lib/messaging/rooms'
import { credentials, personal } from '@/lib/messaging/transport'
import { audience } from '@/lib/messaging/recipients'

type Context = { params: Promise<{ id: string; action?: string[] }> }
function route(req: Request, ctx: Context) {
  return handle(req, async () => {
    const userId = await actor()
    const { id, action = [] } = await ctx.params
    const [op, member] = action
    if (action.length > 1 && !(req.method === 'DELETE' && op === 'members' && action.length === 2)) throw new ChatError(404)
    const query = new URL(req.url).searchParams
    if (req.method === 'GET') {
      if (op === 'messages') return json(await history(id, userId, query))
      if (!op || op === 'members') {
        const { room, seat, canSend } = await access(db, id, userId)
        const seats = await audience(db, room, userId)
        const profiles = await db.user.findMany({ where: { id: { in: seats.map(s => s.userId) } },
          select: { id: true, displayName: true, username: true } })
        const roles = new Map(seats.map(s => [s.userId, s.role]))
        return json({ id, title: room.title, kind: room.kind, description: room.description, canSend, role: seat.role,
          members: profiles.map(p => ({ id: p.id, name: p.displayName || p.username, role: roles.get(p.id) })) })
      }
    }
    if (req.method === 'PATCH' && !op) return json(await patchRoom(userId, id, await req.json()))
    if (req.method === 'DELETE' && member) {
      const data = z.object({ clubId: identifier.optional(), role: z.literal('ADMIN').optional(), reauthPassword: z.string().optional() }).parse(await req.json().catch(() => ({})))
      return json(await changeMember(userId, id, { ...data, userId: member }, true))
    }
    if (req.method === 'POST') {
      if (op === 'realtime-token') {
        await access(db, id, userId)
        return json(credentials(userId, [personal(userId)]))
      }
      if (op === 'members') return json(await changeMember(userId, id, await req.json(), false))
      if (op === 'read') return json(await markRead(id, userId, z.object({ messageId: identifier }).parse(await req.json()).messageId))
      if (op === 'messages') {
        const result = await send(userId, { id }, sendInput.required({ clientId: true }).parse(await req.json()))
        return json(result, result.duplicate ? 200 : 201)
      }
    }
    throw new ChatError(404)
  })
}

export { route as GET, route as POST, route as DELETE, route as PATCH }
