import { actor } from '@/lib/messaging/access'
import { handle, json } from '@/lib/messaging/http'
import { createRoom } from '@/lib/messaging/rooms'
import { inbox } from '@/lib/messaging/inbox'

export function GET(req: Request) {
  return handle(req, async () => json(await inbox(await actor(), new URL(req.url).searchParams)))
}

export function POST(req: Request) {
  return handle(req, async () => json(await createRoom(await actor(), await req.json()), 201))
}
