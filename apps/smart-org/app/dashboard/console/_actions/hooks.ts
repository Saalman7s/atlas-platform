// react-query hooks for card ۳۰'s write verbs — pattern:
// `../_security/hooks.ts` (card ۲۹'s own nonce-fetch shape, duplicated
// locally rather than importing a `'use client'` file from another card's
// directory for one helper function).
'use client'

import { useMutation } from '@tanstack/react-query'
import type { ConsoleVerbClass } from '../_security/hooks'
import { wakeErrorMessage } from './strings'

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

/** کارت ۶۶: همه‌ی verbهای تک‌سشنی — instance اختیاری (ردیف بی instance سرور defaultInstanceKey می‌گذارد) */
export interface SendMessageInput {
  station: string
  short: string
  text: string
  instance?: string
  /** SMO-M35/B: ارسال فوری یا با انتظار بیکاری. پیش‌فرض 'wait'. */
  mode?: 'wait' | 'urgent'
}
export interface SendMessageResult {
  delivered: boolean
  evidence: string | null
  reason: string | null
  /** SMO-M34/C: true when session-console queued the message (پیام در صف) */
  queued: boolean
  /** SMO-M35/B: interrupt metadata for tooltip (optional, present when upstream sends it) */
  interrupt?: { ok: boolean; evidence: string | null } | null
}

export function useSendConsoleMessageAction() {
  return useMutation({
    mutationFn: async (input: SendMessageInput): Promise<SendMessageResult> => {
      const { status, data } = await postJson('/api/console/actions/message', input)
      throwIfStepUp(status, data, 'write')
      if (!data?.success) throw new Error(data?.error ?? 'ارسال پیام ناموفق بود')
      return {
        delivered: !!data.delivered,
        evidence: data.evidence ?? null,
        reason: data.reason ?? null,
        queued: !!data.queued,
        interrupt: data.interrupt ?? null,
      }
    },
  })
}

export interface StopSessionInput {
  station: string
  short: string
  confirmWorking?: boolean
  instance?: string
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

/** Thrown only by `wake`, on HTTP 409 (`needs_confirmation`) — the blocked
 * session has no live process and the upstream service wants the human
 * to say so explicitly before it is woken (card ۴۷ rule ۷). The dialog's
 * job is to show the "می‌دانم پروسه‌ای ندارد…" checkbox and retry with
 * `confirmNoProcess: true`, never to treat this as a generic error —
 * same split `ConsoleSessionWorkingError` already does for `stop`. */
export class ConsoleWakeNeedsConfirmationError extends Error {
  constructor() {
    super('نیاز به تایید «پروسه‌ای ندارد»')
    this.name = 'ConsoleWakeNeedsConfirmationError'
  }
}

export interface WakeSessionInput {
  station: string
  short: string
  confirmNoProcess?: boolean
  instance?: string
}
export type WakeSessionResult =
  | { woken: true; state: string | null; pid: number | null }
  | { woken: false; reason: string | null }

export function useWakeConsoleSessionAction() {
  return useMutation({
    mutationFn: async (input: WakeSessionInput): Promise<WakeSessionResult> => {
      const { status, data } = await postJson('/api/console/actions/wake', input)
      throwIfStepUp(status, data, 'spawn')
      if (status === 409 && data?.code === 'needs_confirmation') throw new ConsoleWakeNeedsConfirmationError()
      if (!data?.success) {
        // Every other upstream code becomes ONE Persian sentence here —
        // `wakeErrorMessage` (`./strings.ts`) is the single place that
        // formats the dynamic ones (two numbers, a state label, a reset
        // time), so this hook never builds a sentence itself and never
        // lets a raw code or status number reach the dialog.
        throw new Error(wakeErrorMessage(data?.code ?? 'unknown', data))
      }
      if (data.woken === true) return { woken: true, state: data.state ?? null, pid: data.pid ?? null }
      return { woken: false, reason: data.reason ?? null }
    },
  })
}

// ─── SMO-M35/B: Interrupt ─────────────────────────────────────────────────────

export interface InterruptSessionInput {
  station: string
  short: string
  instance?: string
}
export interface InterruptSessionResult {
  ok: boolean
  evidence: string | null
}

/** Sends POST /api/console/actions/interrupt. Used by the "توقف کار و ارسال
 *  پیام" button on queued bubbles. After this resolves, the caller should
 *  immediately re-send the same message text with `mode: 'urgent'`. */
export function useInterruptConsoleSessionAction() {
  return useMutation({
    mutationFn: async (input: InterruptSessionInput): Promise<InterruptSessionResult> => {
      const { status, data } = await postJson('/api/console/actions/interrupt', input)
      throwIfStepUp(status, data, 'write')
      if (!data?.success) throw new Error(data?.error ?? 'توقف سشن ناموفق بود')
      return { ok: !!data.ok, evidence: data.evidence ?? null }
    },
  })
}

export interface RequestSuccessorInput {
  code: string
  prompt: string
  instance?: string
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
