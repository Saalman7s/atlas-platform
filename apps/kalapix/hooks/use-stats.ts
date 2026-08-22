import { useQuery } from '@tanstack/react-query'
import { kalapixRequest } from '@/lib/kalapix-client'
import type { KalapixStats } from '@/lib/types'

export function useStats() {
  return useQuery({
    queryKey: ['kalapix', 'stats'],
    queryFn: () => kalapixRequest<KalapixStats>('stats'),
    staleTime: 30_000,
  })
}
