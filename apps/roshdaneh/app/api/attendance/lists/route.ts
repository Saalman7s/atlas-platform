import { attendanceListResponse, json, listIdentity } from '@/lib/attendance-lists/http'
import { createList, createListSchema, listDirectory } from '@/lib/attendance-lists/management'

export async function GET() {
  return attendanceListResponse(async () => json(await listDirectory(await listIdentity())))
}

export async function POST(request: Request) {
  return attendanceListResponse(async () => {
    const identity = await listIdentity()
    const input = createListSchema.parse(await request.json().catch(() => null))
    return json({ list: await createList(identity, input) }, 201)
  })
}
