'use client'

import { Loader2 } from 'lucide-react'
import { Button } from '@atlas/ui'
import { useEnrollTrack } from '@/hooks/use-roshdaneh'

export function EnrollButton({ trackId, size = 'sm' }: { trackId: string; size?: 'sm' | 'md' }) {
  const { mutate, isPending } = useEnrollTrack()
  return (
    <Button variant="primary" size={size} disabled={isPending} onClick={() => mutate(trackId)}>
      {isPending && <Loader2 className="me-1 size-4 animate-spin" />}
      شروع مسیر
    </Button>
  )
}
