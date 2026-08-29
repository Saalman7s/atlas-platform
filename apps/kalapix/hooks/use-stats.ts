import { useQuery } from '@tanstack/react-query'
import { kalapixRequest } from '@/lib/kalapix-client'
import type { KalapixStats } from '@/lib/types'

// Port of the Python dashboard's 30s client-side poll (ui.py's setInterval
// refresh loop) — refetches in the background even while the tab stays
// open and idle, so numbers don't go stale until a manual reload.
export function useStats() {
  return useQuery({
    queryKey: ['kalapix', 'stats'],
    queryFn: () => kalapixRequest<KalapixStats>('stats'),
    staleTime: 30_000,
    refetchInterval: 30_000,
  })
}
