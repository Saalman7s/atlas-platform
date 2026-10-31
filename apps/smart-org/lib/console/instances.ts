// lib/console/instances.ts — card ۶۱'s own path. Resolves "which
// session-console instance (process/port) does this request go to" — one
// instance per Linux user (DESIGN-PERUSER.md §۱ row "کاربر لینوکس ⇒
// کنسول", تصمیم ۲۰/۲۰-ت). This is the ONLY file in this app allowed to
// read `SMART_ORG_CONSOLE_INSTANCES` / `SMART_ORG_CONSOLE_INSTANCE_TOKENS`
// / `SESSION_CONSOLE_URL` / `SESSION_CONSOLE_TOKEN` — `client.ts` takes a
// resolved `ConsoleInstance` object and never touches `process.env`
// itself (card's 🔴 rule, enforced by `grep -n "process.env"
// lib/console/client.ts` ⇒ zero hits).
//
// Parse pattern copied from `lib/ai/stations.ts`'s
// `getConfiguredClaudeStations()`: empty/unset ⇒ `[]` (well, here: the
// back-compat single row — see below), a malformed single entry is
// skipped, never thrown — one typo in one Linux user's row must not take
// every other user's console down. Separator here is `=`, matching
// `services/session-console/.env.example`'s own `SESSION_CONSOLE_STATIONS`
// shape (`key=dir,key=dir`) — NOT `:` like `SMART_ORG_CLAUDE_STATIONS`'s
// `key:label`, because `=` can't collide with the `://` inside a URL
// value the way `:` would.
import type { ConsoleInstance } from './types'

const DEFAULT_BASE_URL = 'http://127.0.0.1:4033'
const DEFAULT_INSTANCE_KEY = 'saeed'

function parseKeyValueCsv(raw: string | undefined): Map<string, string> {
  const map = new Map<string, string>()
  if (!raw) return map
  for (const entry of raw.split(',')) {
    const trimmed = entry.trim()
    if (!trimmed) continue
    const sep = trimmed.indexOf('=')
    if (sep <= 0) continue
    const key = trimmed.slice(0, sep).trim()
    const value = trimmed.slice(sep + 1).trim()
    if (!key || !value) continue
    map.set(key, value)
  }
  return map
}

/**
 * `SMART_ORG_CONSOLE_INSTANCES` (`key=baseUrl,…`) +
 * `SMART_ORG_CONSOLE_INSTANCE_TOKENS` (`key=token,…`), one row per Linux
 * user. Both unset/empty ⇒ the mandatory backward-compat row: exactly one
 * instance keyed `'saeed'`, built from `SESSION_CONSOLE_URL` /
 * `SESSION_CONSOLE_TOKEN` — bit-for-bit today's single-instance 3019
 * behaviour (card's must-have, DESIGN.md §۴ default unchanged).
 *
 * 🔴 No silent fallback: a key present in `…_INSTANCES` but missing (or
 * blank) in `…_TOKENS` is DROPPED — never given another row's token, and
 * never the generic `SESSION_CONSOLE_TOKEN` either. A wrong one-line
 * mapping here would hand the `saeed` instance's token (and therefore
 * every manager session under it) to whoever owns the dropped key's row.
 * Logged once per offending key so the gap is visible, not silent.
 */
export function listConsoleInstances(): ConsoleInstance[] {
  const rawInstances = process.env.SMART_ORG_CONSOLE_INSTANCES
  const rawTokens = process.env.SMART_ORG_CONSOLE_INSTANCE_TOKENS

  if (!rawInstances && !rawTokens) {
    return [
      {
        key: DEFAULT_INSTANCE_KEY,
        baseUrl: (process.env.SESSION_CONSOLE_URL || DEFAULT_BASE_URL).replace(/\/+$/, ''),
        token: process.env.SESSION_CONSOLE_TOKEN || '',
      },
    ]
  }

  const baseUrls = parseKeyValueCsv(rawInstances)
  const tokens = parseKeyValueCsv(rawTokens)

  const instances: ConsoleInstance[] = []
  for (const [key, baseUrl] of baseUrls) {
    const token = tokens.get(key)
    if (!token) {
      console.warn(
        `lib/console/instances: نمونه‌ی کنسول "${key}" در SMART_ORG_CONSOLE_INSTANCES هست ولی توکنی در ` +
          `SMART_ORG_CONSOLE_INSTANCE_TOKENS ندارد — این ردیف کنار گذاشته شد (بی fallback به توکن دیگری)`,
      )
      continue
    }
    instances.push({ key, baseUrl: baseUrl.replace(/\/+$/, ''), token })
  }
  return instances
}

/** Unknown key ⇒ `null` (caller answers 404) — NEVER the default/back-
 * compat instance. Same "no silent fallback" reasoning as
 * `listConsoleInstances`: a typo'd key in a caller must surface as a
 * clean 404, not quietly reach the `saeed` instance. */
export function getConsoleInstance(key: string): ConsoleInstance | null {
  return listConsoleInstances().find((instance) => instance.key === key) ?? null
}

/** At least one instance carries a token — same truth `client.ts`'s
 * `isConsoleConfigured()` already answered for the single-instance case,
 * now delegated here since it is the one place allowed to read the env. */
export function isAnyConsoleInstanceConfigured(): boolean {
  return listConsoleInstances().some((instance) => Boolean(instance.token))
}
