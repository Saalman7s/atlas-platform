'use client'

import { useQuery } from '@tanstack/react-query'
import { kalapixRequest } from '@/lib/kalapix-client'
import type { KalapixJobStatus } from '@/lib/types'

const TERMINAL_STATES = new Set(['completed', 'failed'])

export function useJobStatus(queue: string | null | undefined, jobId: string | null | undefined) {
  const query = useQuery({
    queryKey: ['kalapix', 'job', queue, jobId],
    queryFn: () => kalapixRequest<KalapixJobStatus>(`jobs/${queue}/${jobId}`),
    enabled: !!queue && !!jobId,
    refetchInterval: (q) => {
      const state = q.state.data?.state
      if (!state || TERMINAL_STATES.has(state)) return false
      return 2500
    },
  })

  const state = query.data?.state ?? null

  return {
    state,
    progress: query.data?.progress ?? null,
    returnvalue: query.data?.returnvalue ?? null,
    failedReason: query.data?.failedReason ?? null,
    isRunning: !!state && !TERMINAL_STATES.has(state),
    isLoading: query.isLoading,
  }
}
