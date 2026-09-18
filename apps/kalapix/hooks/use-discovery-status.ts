import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { kalapixRequest } from '@/lib/kalapix-client'
import type { KalapixDiscoveryStatus } from '@/lib/types'

// وقتی paused=true معمولاً کسی همان لحظه منتظر جواب است — 10 ثانیه پول کافی
// است تا بعد از زدن «تأیید کردم» تغییر وضعیت زود دیده شود.
export function useDiscoveryStatus() {
  return useQuery({
    queryKey: ['kalapix', 'discovery-status'],
    queryFn: () => kalapixRequest<KalapixDiscoveryStatus>('discovery-status'),
    staleTime: 10_000,
    refetchInterval: 10_000,
  })
}

export function useResumeDiscovery() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => kalapixRequest<KalapixDiscoveryStatus>('discovery-status/resume', { method: 'POST' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['kalapix', 'discovery-status'] }),
  })
}
