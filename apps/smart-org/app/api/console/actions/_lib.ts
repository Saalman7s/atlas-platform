// Shared plumbing for the five write-verb action routes (this card's own
// path, `api/console/actions/**`). Deliberately NOT `lib/console/client.ts`
// (card ۲۸'s path — read-only verbs, GET only, not owned by this card):
// posting to session-console's write verbs needs the `X-Console-Unlock`
// header and a per-verb body/response shape, so this file stays local to
// this directory instead of reaching into another card's file. Re-exports
// the three small pieces of `client.ts` every route here still needs
// (station/short validation, the "not configured" error type) rather than
// duplicating their logic.
//
// 🔴 کارت ۶۲: پیش از این کارت، `consoleWriteFetch` فقط
// `SESSION_CONSOLE_URL`/`SESSION_CONSOLE_TOKEN` ی سراسری را می‌خواند —
// یعنی هر نوشتن، حتی برای کاربری که گیت به نمونه‌ی دیگری محدودش کرده بود،
// همیشه همان نمونه‌ی ۴۰۳۳ را می‌زد. اکنون `ConsoleInstance`ی resolve‌شده
// (کارت ۶۱'s shape — `getConsoleInstance`/`defaultInstanceKey` در خودِ
// route) را می‌گیرد؛ وگرنه تنگ‌کردنِ گیت در `gate.ts` فقط تزئینی بود.
import { NextRequest } from 'next/server'
import {
  isValidStation,
  isValidShortId,
  isConsoleConfigured,
  ConsoleNotConfiguredError,
  ConsoleUpstreamError,
} from '@/lib/console/client'
import { listConsoleInstances } from '@/lib/console/instances'
import { resignUnlockTokenFor } from '@/lib/console/auth/token'
import type { ConsoleInstance } from '@/lib/console/types'

export { isValidStation, isValidShortId, isConsoleConfigured, ConsoleNotConfiguredError, ConsoleUpstreamError }

export function clientIp(req: NextRequest): string | null {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null
}

export interface ConsoleWriteResponse {
  status: number
  json: Record<string, unknown> | null
}

/**
 * POSTs to one of session-console's write verbs, against the resolved
 * INSTANCE's own `baseUrl`/`token` — never a global env var (کارت ۶۲).
 * `unlockToken` is the RAW `console_unlock` cookie value — the exact HMAC
 * string `services/session-console/lib/unlock-token.js` independently
 * re-verifies (card ۳۰ bullet ۱۰: "خودِ سرویس HMAC کارت ۲۹ را چک می‌کند"),
 * forwarded byte-for-byte as `X-Console-Unlock`, never re-derived here.
 *
 * Back-compat overload (کارت ۶۲): `lib/ai/console-bridge.ts` (card ۴۹'s
 * own path, not this card's to edit) still calls this with no instance —
 * an omitted instance resolves to `listConsoleInstances()`'s own
 * back-compat row, bit-for-bit the pre-card-۶۲ single-instance behaviour.
 */
export function consoleWriteFetch(
  path: string,
  unlockToken: string,
  body: Record<string, unknown>
): Promise<ConsoleWriteResponse>
export function consoleWriteFetch(
  instance: ConsoleInstance,
  path: string,
  unlockToken: string,
  body: Record<string, unknown>
): Promise<ConsoleWriteResponse>
export async function consoleWriteFetch(
  a: ConsoleInstance | string,
  b: string,
  c: string | Record<string, unknown>,
  d?: Record<string, unknown>
): Promise<ConsoleWriteResponse> {
  const instance = typeof a === 'string' ? listConsoleInstances()[0] : a
  const path = typeof a === 'string' ? a : b
  const unlockToken = typeof a === 'string' ? b : (c as string)
  const body = typeof a === 'string' ? (c as Record<string, unknown>) : (d as Record<string, unknown>)

  if (!instance?.token) throw new ConsoleNotConfiguredError()

  // هر کنسول توکن unlock را با `SESSION_CONSOLE_TOKEN` ی خودش verify می‌کند.
  // توکنی که پنل صادر کرده با secret ی پنل امضا شده — برای instance ی غیر
  // saeed (مثلاً sec01/tech01) که secret متفاوتی دارد، باید پیش از ارسال با
  // secret ی آن instance دوباره امضا شود. برای saeed (که secret یکی است)
  // resign خروجی یکسانی می‌دهد و رفتار فرقی نمی‌کند.
  const resignedToken = resignUnlockTokenFor(unlockToken, instance.token) ?? unlockToken

  let res: Response
  try {
    res = await fetch(`${instance.baseUrl}${path}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${instance.token}`,
        'x-console-unlock': resignedToken,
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
