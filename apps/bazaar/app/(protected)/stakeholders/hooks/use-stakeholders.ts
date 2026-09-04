// Source: apps/bazaar/app/(protected)/exhibitions/hooks/use-exhibitions.ts (همان الگو)
'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { apiFetch, jsonBody } from '@/lib/api-fetch'
import type {
  CapitalLedgerResponse,
  CapitalMoveKind,
  StakeholderListResponse,
  StakeholderPayload,
  StakeholderRow,
} from '../types'

const ROOT_KEY = 'bazaar-stakeholders'

function useInvalidateStakeholders() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [ROOT_KEY] })
}

export function useStakeholders(includeInactive = false) {
  return useQuery({
    queryKey: [ROOT_KEY, 'list', includeInactive],
    queryFn: () =>
      apiFetch<StakeholderListResponse>(`/api/stakeholders${includeInactive ? '?all=1' : ''}`),
    placeholderData: (prev) => prev,
  })
}

export function useCapitalLedger(stakeholderId: string | null) {
  return useQuery({
    queryKey: [ROOT_KEY, 'ledger', stakeholderId],
    queryFn: () => apiFetch<CapitalLedgerResponse>(`/api/stakeholders/${stakeholderId}/ledger`),
    enabled: Boolean(stakeholderId),
  })
}

export function useCreateStakeholder() {
  const invalidate = useInvalidateStakeholders()
  return useMutation({
    mutationFn: (data: StakeholderPayload) =>
      apiFetch<{ success: true; data: StakeholderRow }>('/api/stakeholders', jsonBody('POST', data)),
    onSuccess: () => {
      invalidate()
      toast.success('ذی‌نفع ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}

export function useUpdateStakeholder() {
  const invalidate = useInvalidateStakeholders()
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<StakeholderPayload> & { id: string; isActive?: boolean }) =>
      apiFetch<{ success: true; data: StakeholderRow }>(`/api/stakeholders/${id}`, jsonBody('PATCH', data)),
    onSuccess: () => invalidate(),
    onError: (err: Error) => toast.error(err.message),
  })
}

export interface CapitalMovePayload {
  kind: Extract<CapitalMoveKind, 'CONTRIBUTION' | 'WITHDRAWAL' | 'ADJUSTMENT'>
  amount: number
  occurredAt: string
  note?: string | null
}

export function useCreateCapitalMove(stakeholderId: string) {
  const invalidate = useInvalidateStakeholders()
  return useMutation({
    mutationFn: (data: CapitalMovePayload) =>
      apiFetch<{ success: true; data: unknown }>(
        `/api/stakeholders/${stakeholderId}/ledger`,
        jsonBody('POST', data),
      ),
    onSuccess: () => {
      invalidate()
      toast.success('حرکت سرمایه ثبت شد')
    },
    onError: (err: Error) => toast.error(err.message),
  })
}
