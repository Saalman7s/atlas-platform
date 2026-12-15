import { actor } from '@/lib/messaging/access'
import { handle, json } from '@/lib/messaging/http'
import { credentials, personal } from '@/lib/messaging/transport'

export function POST(req: Request) {
  return handle(req, async () => {
    const id = await actor()
    return json(credentials(id, [personal(id)]))
  })
}
