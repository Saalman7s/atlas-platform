// react-query hooks برای پنل step-up کنسول — الگو: app/dashboard/users/_hooks.ts
'use client'

import { useMutation } from '@tanstack/react-query'

const NONCE_HEADER = 'x-console-nonce'

async function fetchNonce(): Promise<string> {
  const res = await fetch('/api/console/nonce', { method: 'GET' })
  if (!res.ok) throw new Error('نانس دریافت نشد')
  const data = (await res.json()) as { nonce: string }
  return data.nonce
}

export function useSendConsoleCode() {
  return useMutation({
    mutationFn: async () => {
      const nonce = await fetchNonce()
      const res = await fetch('/api/console/unlock/send', {
        method: 'POST',
        headers: { [NONCE_HEADER]: nonce },
      })
      const data = (await res.json()) as { success: boolean; error?: string }
      if (!res.ok || !data.success) throw new Error(data.error ?? 'ارسال کد ناموفق بود')
    },
  })
}

export type ConsoleVerbClass = 'read' | 'write' | 'destructive' | 'spawn'

export interface VerifyConsoleCodeInput {
  code: string
  verbClass: ConsoleVerbClass
  deviceLabel?: string
}

export interface VerifyConsoleCodeResult {
  enrolledNewDevice: boolean
}

export function useVerifyConsoleCode() {
  return useMutation({
    mutationFn: async (input: VerifyConsoleCodeInput): Promise<VerifyConsoleCodeResult> => {
      const nonce = await fetchNonce()
      const res = await fetch('/api/console/unlock', {
        method: 'POST',
        headers: { 'content-type': 'application/json', [NONCE_HEADER]: nonce },
        body: JSON.stringify(input),
      })
      const data = (await res.json()) as { success: boolean; error?: string; enrolledNewDevice?: boolean }
      if (!res.ok || !data.success) {
        if (res.status === 429) throw new Error('rate-limited')
        throw new Error(data.error ?? 'کد نامعتبر است')
      }
      return { enrolledNewDevice: !!data.enrolledNewDevice }
    },
  })
}
