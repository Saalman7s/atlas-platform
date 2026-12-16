import { db, type Prisma } from '@/bonyad/lib/db'

const MIN_KEY_LENGTH = 8
const MAX_KEY_LENGTH = 200

export type IdempotencyKeyInput = { key: string | null; error?: string }

export function readIdempotencyKey(request: Request): IdempotencyKeyInput {
  const raw = request.headers.get('idempotency-key')
  if (raw == null || raw.trim() === '') return { key: null }
  const key = raw.trim()
  if (key.length < MIN_KEY_LENGTH || key.length > MAX_KEY_LENGTH) {
    return { key: null, error: 'شناسهٔ درخواست (Idempotency-Key) باید بین ۸ تا ۲۰۰ نویسه باشد.' }
  }
  return { key }
}

export async function findIdempotentResponse(scope: string, userId: string, key: string | null) {
  if (!key) return null
  return db.idempotencyKey.findUnique({
    where: { scope_userId_key: { scope, userId, key } },
    select: { statusCode: true, response: true },
  })
}

export function replayResponse(row: { statusCode: number; response: Prisma.JsonValue }) {
  return Response.json(row.response, {
    status: row.statusCode,
    headers: { 'Cache-Control': 'private, no-store', 'Idempotency-Replayed': 'true' },
  })
}

export async function saveIdempotentResponse(
  client: Prisma.TransactionClient | typeof db,
  input: { scope: string; userId: string; key: string | null; statusCode: number; response: Prisma.InputJsonValue },
) {
  if (!input.key) return
  await client.idempotencyKey.create({
    data: {
      scope: input.scope,
      userId: input.userId,
      key: input.key,
      statusCode: input.statusCode,
      response: input.response,
    },
  })
}
