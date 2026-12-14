import { attendanceListResponse, identifiers, json, listIdentity, offset } from '@/lib/attendance-lists/http'
import { changeList, listChange, listDetail } from '@/lib/attendance-lists/management'

type Context = { params: Promise<{ listId: string }> }

export async function GET(request: Request, { params }: Context) {
  return attendanceListResponse(async () => {
    const { listId } = identifiers.parse(await params)
    const query = new URL(request.url).searchParams
    return json(await listDetail(await listIdentity(), listId, offset.parse(query.get('offset')),
      query.has('auditOffset') ? offset.parse(query.get('auditOffset')) : undefined))
  })
}

export async function PATCH(request: Request, { params }: Context) {
  return attendanceListResponse(async () => {
    const { listId } = identifiers.parse(await params)
    const identity = await listIdentity()
    const input = listChange.parse(await request.json().catch(() => null))
    return json(await changeList(identity, listId, input))
  })
}
