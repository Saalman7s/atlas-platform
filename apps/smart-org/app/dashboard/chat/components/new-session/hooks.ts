// react-query hook for card ۵۷'s "جدید" bridge — pattern:
// `app/dashboard/console/_actions/hooks.ts` (nonce-fetch + step-up throw
// shape), duplicated locally rather than importing a `'use client'` file
// from another card's directory for one helper function (same posture
// that file's own comment documents for its own `../_security/hooks.ts`
// duplication).
'use client'

import { useMutation } from '@tanstack/react-query'
import type { ConsoleVerbClass } from '../../../console/_security/hooks'
import { newSessionErrorMessage } from './strings'

// Not imported from '@/lib/console/auth': that barrel pulls otp.ts → db (pg) and
// csrf.ts → node crypto into the client bundle. Keep equal to csrf.ts's CONSOLE_NONCE_HEADER.
const CONSOLE_NONCE_HEADER = 'x-console-nonce'

async function fetchNonce(): Promise<string> {
  const res = await fetch('/api/console/nonce', { method: 'GET' })
  if (!res.ok) throw new Error('نانس دریافت نشد')
  const data = (await res.json()) as { nonce: string }
  return data.nonce
}

async function postJson(path: string, body: object): Promise<{ status: number; data: any }> {
  const nonce = await fetchNonce()
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', [CONSOLE_NONCE_HEADER]: nonce },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => null)
  return { status: res.status, data }
}

/** Thrown when the bridge answers `requiresUnlock: true` (HTTP ۴۰۳) — the
 * caller's job is to open `StepUpDialog` for `verbClass` ('spawn', always
 * — card's 🔴 rule: never a new unlock class) and retry the SAME mutation. */
export class ConsoleStepUpRequiredError extends Error {
  verbClass: ConsoleVerbClass
  constructor(verbClass: ConsoleVerbClass) {
    super('نیاز به تایید دومرحله‌ای')
    this.name = 'ConsoleStepUpRequiredError'
    this.verbClass = verbClass
  }
}

function throwIfStepUp(status: number, data: any): void {
  if (status === 403 && data?.requiresUnlock) {
    throw new ConsoleStepUpRequiredError((data.verbClass ?? 'spawn') as ConsoleVerbClass)
  }
}

export interface NewSessionInput {
  code: string
  /** کارت ۶۶: اختیاری — فقط وقتی چند نمونه در دامنه است. */
  instance?: string
  /** A3: اختیاری — ایستگاهِ دلخواه برای spawn؛ سرور آن را در فهرست ایستگاه‌های
   * مجازِ instance validate می‌کند (وگرنه 400 `station_not_allowed`). */
  station?: string
}

export type NewSessionResult =
  | { mode: 'wake'; station: string; short: string; woken: boolean; instance?: string }
  | { mode: 'successor'; name: string | null; shortId: string | null; station: string | null; instance?: string }

export function useNewSessionAction() {
  return useMutation({
    mutationFn: async (input: NewSessionInput): Promise<NewSessionResult> => {
      // کارت ۶۶: instance در body — سرور آن را به نمونه‌ی درخواست‌شده می‌دهد.
      // اگر نباشد، سرور defaultInstanceKey() را می‌گذارد.
      const { status, data } = await postJson('/api/console/actions/new', input)
      throwIfStepUp(status, data)
      if (!data?.success) {
        // Every upstream/bridge code becomes ONE Persian sentence here —
        // `newSessionErrorMessage` (`./strings.ts`) is the single place
        // that formats it, so a raw code/status never reaches the dialog.
        throw new Error(newSessionErrorMessage(data?.code ?? 'unknown', data))
      }
      if (data.mode === 'wake') {
        return { mode: 'wake', station: data.station, short: data.short, woken: data.woken === true, instance: input.instance }
      }
      return {
        mode: 'successor',
        name: data.name ?? null,
        shortId: data.shortId ?? null,
        station: data.station ?? null,
        instance: input.instance,
      }
    },
  })
}
