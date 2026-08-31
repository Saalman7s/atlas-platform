'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import { ACTIVE_SHIFT_KEY } from '../../shifts/hooks/use-shifts'

export type CardReaderDriverName = 'MANUAL' | 'MOCK' | 'HTTP_JSON' | 'TCP_RAW'
export type CardPaymentStatus = 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'TIMEOUT' | 'UNKNOWN'

export interface CardReaderTerminal {
  id: string
  name: string
  driver: CardReaderDriverName
  host: string | null
  port: number | null
  terminalCode: string | null
  merchantCode: string | null
  amountUnit: 'RIAL' | 'TOMAN'
  timeoutSeconds: number
  isActive: boolean
  isDefault: boolean
}

export interface CardPaymentOutcome {
  paymentId: string
  refId: string
  status: CardPaymentStatus
  message: string
  terminalRef: string | null
  cardMask: string | null
  terminalName: string
  driver: CardReaderDriverName
  amount: number
  manual: boolean
}

export const CARD_TERMINALS_KEY = ['bazaar-card-reader-terminals'] as const

export function useCardReaderTerminals(enabled = true) {
  return useQuery({
    queryKey: CARD_TERMINALS_KEY,
    queryFn: () => apiFetch<{ success: true; data: CardReaderTerminal[] }>('/api/card-reader-terminals'),
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}

export function useRequestCardPayment(invoiceId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (terminalId: string | null) =>
      apiFetch<{ success: true; data: CardPaymentOutcome }>(
        `/api/invoices/${invoiceId}/card-payment`,
        jsonBody('POST', { terminalId }),
      ),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ACTIVE_SHIFT_KEY })
      qc.invalidateQueries({ queryKey: ['bazaar-invoices'] })
    },
    // ⚠️ هیچ تلاش مجدد خودکاری — یک درخواست ناموفق ممکن است در واقع پول را کسر کرده باشد
    retry: false,
  })
}

/** تعیین تکلیف دستی یک تراکنش با نتیجهٔ نامعلوم — تصمیمش با آدم است، نه با کد. */
export function useResolveCardPayment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      paymentId: string
      status: 'SUCCESS' | 'FAILED'
      terminalRef?: string
      cardMask?: string
    }) =>
      apiFetch<{ success: true }>(
        `/api/payments/${input.paymentId}`,
        jsonBody('PATCH', {
          status: input.status,
          terminalRef: input.terminalRef,
          cardMask: input.cardMask,
        }),
      ),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ACTIVE_SHIFT_KEY })
      qc.invalidateQueries({ queryKey: ['bazaar-invoices'] })
    },
    retry: false,
  })
}
