import { z } from 'zod'

const cursorPayloadSchema = z.object({ id: z.string().min(1).max(255), createdAt: z.string().datetime() })

export type ExploreCursor = { id: string; createdAt: Date }

export function encodeExploreCursor(cursor: ExploreCursor): string {
  return Buffer.from(JSON.stringify({ id: cursor.id, createdAt: cursor.createdAt.toISOString() })).toString('base64url')
}

export function decodeExploreCursor(value: string | null): ExploreCursor | null {
  if (!value || value.length > 512) return null
  try {
    const parsed = cursorPayloadSchema.safeParse(JSON.parse(Buffer.from(value, 'base64url').toString('utf8')))
    if (!parsed.success) return null
    return { id: parsed.data.id, createdAt: new Date(parsed.data.createdAt) }
  } catch {
    return null
  }
}
