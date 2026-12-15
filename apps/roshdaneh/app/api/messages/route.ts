import { actor } from '@/lib/messaging/access'
import { handle, json } from '@/lib/messaging/http'
import { identifier, sendInput, send } from '@/lib/messaging/messages'
import { inbox } from '@/lib/messaging/inbox'

export function GET(req: Request) {
  return handle(req, async () => json(await inbox(await actor(), new URL(req.url).searchParams, true)))
}

export function POST(req: Request) {
  return handle(req, async () => {
    const userId = await actor()
    const data = sendInput.extend({ toUserId: identifier }).parse(await req.json())
    const result = await send(userId, { to: data.toUserId }, data)
    return json(result, result.duplicate ? 200 : 201)
  })
}
