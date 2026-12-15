import { actor } from '@/lib/messaging/access'
import { handle, json } from '@/lib/messaging/http'
import { directory } from '@/lib/messaging/rooms'

export function GET(req: Request) {
  return handle(req, async () => {
    const q = new URL(req.url).searchParams
    return json(await directory(await actor(), q.get('club') || undefined, q.get('q') || ''))
  })
}
