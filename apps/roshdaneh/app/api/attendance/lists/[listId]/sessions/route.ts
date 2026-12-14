import { attendanceListResponse, identifiers, json, listIdentity } from '@/lib/attendance-lists/http'
import { createSession, createSessionSchema } from '@/lib/attendance-lists/sessions'

export async function POST(request: Request, { params }: { params: Promise<{ listId: string }> }) {
  return attendanceListResponse(async () => {
    const { listId } = identifiers.parse(await params)
    const identity = await listIdentity()
    const input = createSessionSchema.parse(await request.json().catch(() => null))
    return json({ session: await createSession(identity, listId, input) }, 201)
  })
}
