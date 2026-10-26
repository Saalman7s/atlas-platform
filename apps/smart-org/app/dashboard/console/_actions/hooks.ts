// react-query hooks for card ۳۰'s write verbs — pattern:
// `../_security/hooks.ts` (card ۲۹'s own nonce-fetch shape, duplicated
// locally rather than importing a `'use client'` file from another card's
// directory for one helper function).
'use client'

import { useMutation } from '@tanstack/react-query'
import type { ConsoleVerbClass } from '../_security/hooks'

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

/** Thrown when an action route answers `requiresUnlock: true` (HTTP 403) —
 * the caller's job is to open `StepUpDialog` for `verbClass` and retry the
 * SAME mutation, never to show this as a generic error. */
export class ConsoleStepUpRequiredError extends Error {
  verbClass: ConsoleVerbClass
  constructor(verbClass: ConsoleVerbClass) {
    super('نیاز به تایید دومرحله‌ای')
    this.name = 'ConsoleStepUpRequiredError'
    this.verbClass = verbClass
  }
}

/** Thrown only by `stop`, on HTTP 409 (`session_working`) — the card's T9
 * control. The dialog's job is to show the second "می‌دانم در حال کار
 * است" confirmation and retry with `confirmWorking: true`, never to treat
 * this as a transport error. */
export class ConsoleSessionWorkingError extends Error {
  constructor() {
    super('سشن در حال کار است')
    this.name = 'ConsoleSessionWorkingError'
  }
}

function throwIfStepUp(status: number, data: any, fallbackVerbClass: ConsoleVerbClass): void {
  if (status === 403 && data?.requiresUnlock) {
    throw new ConsoleStepUpRequiredError((data.verbClass ?? fallbackVerbClass) as ConsoleVerbClass)
  }
}

export interface SendMessageInput {
  station: string
  short: string
  text: string
}
export interface SendMessageResult {
  delivered: boolean
  evidence: string | null
  reason: string | null
}

export function useSendConsoleMessageAction() {
  return useMutation({
    mutationFn: async (input: SendMessageInput): Promise<SendMessageResult> => {
      const { status, data } = await postJson('/api/console/actions/message', input)
      throwIfStepUp(status, data, 'write')
      if (!data?.success) throw new Error(data?.error ?? 'ارسال پیام ناموفق بود')
      return { delivered: !!data.delivered, evidence: data.evidence ?? null, reason: data.reason ?? null }
    },
  })
}

export interface StopSessionInput {
  station: string
  short: string
  confirmWorking?: boolean
}
export interface StopSessionResult {
  state: string
}

export function useStopConsoleSessionAction() {
  return useMutation({
    mutationFn: async (input: StopSessionInput): Promise<StopSessionResult> => {
      const { status, data } = await postJson('/api/console/actions/stop', input)
      throwIfStepUp(status, data, 'destructive')
      if (status === 409 && data?.sessionWorking) throw new ConsoleSessionWorkingError()
      if (!data?.success) throw new Error(data?.error ?? 'توقف سشن ناموفق بود')
      return { state: data.state ?? 'stopped' }
    },
  })
}

export interface RequestSuccessorInput {
  code: string
  prompt: string
}
export interface RequestSuccessorResult {
  name: string | null
  shortId: string | null
  queued: boolean
}

export function useRequestSuccessorAction() {
  return useMutation({
    mutationFn: async (input: RequestSuccessorInput): Promise<RequestSuccessorResult> => {
      const { status, data } = await postJson('/api/console/actions/successor', input)
      throwIfStepUp(status, data, 'spawn')
      // 🔴 `queued` is NOT an error — the request was accepted and
      // recorded as a `SPAWN_REQUEST`, just not executed yet (DESIGN.md
      // §۴-۱ step ۶: approval is a separate decision from "the HTTP call
      // succeeded"). The dialog renders this as its own outcome, never as
      // a failure.
      if (data?.queued) return { name: null, shortId: null, queued: true }
      if (status === 422) throw new Error('زنجیره‌ای با این کد وجود ندارد')
      if (!data?.success) throw new Error(data?.error ?? 'ساخت جانشین ناموفق بود')
      return { name: data.name ?? null, shortId: data.shortId ?? null, queued: false }
    },
  })
}
