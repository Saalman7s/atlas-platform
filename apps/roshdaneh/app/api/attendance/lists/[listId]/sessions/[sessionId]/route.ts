import { id } from '@/lib/attendance-lists/management'
import { attendanceListResponse, headers, json, listIdentity, offset } from '@/lib/attendance-lists/http'
import { changeSession, exportSession, readSession, sessionChange } from '@/lib/attendance-lists/sessions'
import { z } from 'zod'

const ids = z.strictObject({ listId: id, sessionId: id })
type Context = { params: Promise<{ listId: string; sessionId: string }> }

export async function GET(request: Request, { params }: Context) {
  return attendanceListResponse(async () => {
    const { listId, sessionId } = ids.parse(await params)
    const query = new URL(request.url).searchParams
    if (query.get('format') === 'csv') return json({ error: 'برای دریافت خروجی، رمز عبور را تأیید کنید.' }, 405)
    const session = await readSession(await listIdentity(), listId, sessionId, offset.parse(query.get('offset')))
    return json({ session })
  })
}

export async function POST(request: Request, { params }: Context) {
  return attendanceListResponse(async () => {
    const { listId, sessionId } = ids.parse(await params)
    const body = z.strictObject({ action: z.literal('export'), reauthPassword: z.unknown().optional() }).parse(await request.json().catch(() => null))
    const csv = await exportSession(await listIdentity(), listId, sessionId, body.reauthPassword)
    return new Response(csv, { headers: { ...headers,
      'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="attendance.csv"',
    } })
  })
}

export async function PATCH(request: Request, { params }: Context) {
  return attendanceListResponse(async () => {
    const { listId, sessionId } = ids.parse(await params)
    const identity = await listIdentity()
    const input = sessionChange.parse(await request.json().catch(() => null))
    return json({ session: await changeSession(identity, listId, sessionId, input) })
  })
}
