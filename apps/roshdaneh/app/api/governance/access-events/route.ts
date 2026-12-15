import { getClubScope } from '@/bonyad/lib/clubs/access'
import { accessVersion, watchAccess } from '@/lib/governance/access-events'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const scope = await getClubScope()
  if (!scope) return new Response(null, { status: 204 })
  const encoder = new TextEncoder()
  let cleanup: () => void = () => {}
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let last = ''
      const send = (version: string) => {
        if (last === version) return
        last = version
        controller.enqueue(encoder.encode('data: ' + version + '\n\n'))
      }
      send(accessVersion(scope))
      const stop = watchAccess(scope, send)
      const ping = setInterval(() => controller.enqueue(encoder.encode(': ping\n\n')), 15000)
      const expiry = setTimeout(() => { cleanup(); controller.close() }, 300000)
      cleanup = () => {
        clearTimeout(expiry)
        clearInterval(ping)
        request.signal.removeEventListener('abort', cleanup)
        stop()
      }
      request.signal.addEventListener('abort', cleanup, { once: true })
      if (request.signal.aborted) cleanup()
    },
    cancel() { cleanup() },
  })
  return new Response(stream, { headers: {
    'Content-Type': 'text/event-stream', 'Cache-Control': 'private, no-store, no-transform', 'X-Accel-Buffering': 'no',
  } })
}
