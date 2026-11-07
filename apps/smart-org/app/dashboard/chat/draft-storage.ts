'use client'

// draft-storage.ts — card SMO-M36/D2 item 1: persistent per-session drafts.
//
// The composer text and the open question card's answer (choices + «دیگر»
// text) survive switching between managers and closing the browser. One key
// per session (`instance:station:short`), so two managers never share a draft.
// Removed after a successful send / answer — never by a merely transient
// state (e.g. the session flickering out of `blocked`).
//
// Same storage idiom as `queued-message.ts`'s send mode: every access is in a
// try/catch so private browsing / a full quota degrades to "no persistence",
// never to a crash.
import { useCallback, useState } from 'react'

const PREFIX = 'smart-org.chat.draft'

/** Storage key for one session's draft of one `kind`. `null` until the session is known. */
export function draftKey(
  kind: 'composer' | 'question',
  station: string | undefined,
  short: string | undefined,
  instance: string | undefined,
): string | null {
  if (!station || !short) return null
  return `${PREFIX}.${kind}.${instance ?? ''}:${station}:${short}`
}

/** Raw read — `null` when absent, unreadable or not JSON. */
export function readDraft(key: string | null): unknown {
  if (!key || typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? null : (JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

/** Raw write — `null` removes the entry. */
export function writeDraft(key: string | null, value: unknown): void {
  if (!key || typeof window === 'undefined') return
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // quota / private browsing — the draft just isn't persisted
  }
}

function readText(key: string | null): string {
  const v = readDraft(key)
  return typeof v === 'string' ? v : ''
}

/**
 * Composer draft bound to `key`: `[text, setText]`, where every set is also
 * written to `localStorage` (blank ⇒ entry removed). When `key` changes (the
 * session row resolved after mount, or a different session) the text is
 * re-read for the new key during render — React's "adjust state when a prop
 * changes" pattern, so there is no effect and no flash of the old text.
 */
export function usePersistentDraft(
  key: string | null,
): [string, (next: string | ((prev: string) => string)) => void] {
  const [state, setState] = useState(() => ({ key, text: readText(key) }))
  if (state.key !== key) setState({ key, text: readText(key) })

  const setText = useCallback((next: string | ((prev: string) => string)) => {
    setState((prev) => {
      const text = typeof next === 'function' ? next(prev.text) : next
      // Idempotent write, so a strict-mode double call of the updater is harmless.
      writeDraft(prev.key, text.trim() ? text : null)
      return { key: prev.key, text }
    })
  }, [])

  return [state.key === key ? state.text : readText(key), setText]
}

// ─── Question card draft ─────────────────────────────────────────────────────

/** What the question card persists. `snapshot` ties it to one question: a
 *  draft whose snapshot does not match the open question is ignored. */
export interface QuestionDraft {
  snapshot: string
  step: number
  selections: Map<number, Set<number>>
  otherSelected: Set<number>
  freeTexts: Map<number, string>
}

interface StoredQuestionDraft {
  snapshot: string
  step: number
  selections: [number, number[]][]
  other: number[]
  freeTexts: [number, string][]
}

function isPair<A, B>(v: unknown, a: (x: unknown) => x is A, b: (x: unknown) => x is B): v is [A, B] {
  return Array.isArray(v) && v.length === 2 && a(v[0]) && b(v[1])
}
const isInt = (x: unknown): x is number => Number.isInteger(x)
const isStr = (x: unknown): x is string => typeof x === 'string'
const isIntArr = (x: unknown): x is number[] => Array.isArray(x) && x.every(isInt)

/** The stored draft for `snapshot`, or `null` (absent, malformed, or for another question). */
export function readQuestionDraft(key: string | null, snapshot: string): QuestionDraft | null {
  const v = readDraft(key) as Partial<StoredQuestionDraft> | null
  if (!v || typeof v !== 'object' || v.snapshot !== snapshot) return null
  const selections = Array.isArray(v.selections) ? v.selections.filter((p) => isPair(p, isInt, isIntArr)) : []
  const freeTexts = Array.isArray(v.freeTexts) ? v.freeTexts.filter((p) => isPair(p, isInt, isStr)) : []
  return {
    snapshot,
    step: isInt(v.step) && v.step >= 0 ? v.step : 0,
    selections: new Map(selections.map(([qi, idx]) => [qi, new Set(idx)])),
    otherSelected: new Set(isIntArr(v.other) ? v.other : []),
    freeTexts: new Map(freeTexts),
  }
}

/** Persist the card's answer; an untouched card (nothing chosen, nothing typed) removes the entry. */
export function writeQuestionDraft(key: string | null, d: QuestionDraft): void {
  const freeTexts = [...d.freeTexts].filter(([, t]) => t.trim())
  const selections = [...d.selections].filter(([, s]) => s.size > 0)
  if (selections.length === 0 && d.otherSelected.size === 0 && freeTexts.length === 0) {
    writeDraft(key, null)
    return
  }
  const stored: StoredQuestionDraft = {
    snapshot: d.snapshot,
    step: d.step,
    selections: selections.map(([qi, s]) => [qi, [...s]]),
    other: [...d.otherSelected],
    freeTexts,
  }
  writeDraft(key, stored)
}
