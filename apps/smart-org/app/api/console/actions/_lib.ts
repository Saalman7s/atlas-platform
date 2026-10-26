// Shared plumbing for the three write-verb action routes (this card's own
// path, `api/console/actions/**`). Deliberately NOT `lib/console/client.ts`
// (card ۲۸'s path — read-only verbs, GET only, not owned by this card):
// posting to session-console's write verbs needs the `X-Console-Unlock`
// header and a per-verb body/response shape, so this file stays local to
// this directory instead of reaching into another card's file. Re-exports
// the three small pieces of `client.ts` every route here still needs
// (station/short validation, the "not configured" error type) rather than
// duplicating their logic.
import { NextRequest } from 'next/server'
import {
  isValidStation,
  isValidShortId,
  isConsoleConfigured,
  ConsoleNotConfiguredError,
  ConsoleUpstreamError,
} from '@/lib/console/client'

export { isValidStation, isValidShortId, isConsoleConfigured, ConsoleNotConfiguredError, ConsoleUpstreamError }

const DEFAULT_BASE_URL = 'http://127.0.0.1:4033'

function baseUrl(): string {
  return (process.env.SESSION_CONSOLE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '')
}

export function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export interface ConsoleWriteResponse {
  status: number
  json: Record<string, unknown> | null
}

/**
 * POSTs to one of session-console's three write verbs. `unlockToken` is the
 * RAW `console_unlock` cookie value — the exact HMAC string
 * `services/session-console/lib/unlock-token.js` independently re-verifies
 * (card ۳۰ bullet ۱۰: "خودِ سرویس HMAC کارت ۲۹ را چک می‌کند"), forwarded
 * byte-for-byte as `X-Console-Unlock`, never re-derived here.
 */
export async function consoleWriteFetch(
  path: string,
  unlockToken: string,
  body: Record<string, unknown>
): Promise<ConsoleWriteResponse> {
  const token = process.env.SESSION_CONSOLE_TOKEN
  if (!token) throw new ConsoleNotConfiguredError()

  let res: Response
  try {
    res = await fetch(`${baseUrl()}${path}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'x-console-unlock': unlockToken,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    })
  } catch (error) {
    // ECONNREFUSED / DNS / timeout — same posture as `client.ts`'s own
    // `consoleFetch`: never an uncaught throw past this module.
    throw new ConsoleUpstreamError(null, error instanceof Error ? error.message : String(error))
  }

  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null
  return { status: res.status, json }
}
