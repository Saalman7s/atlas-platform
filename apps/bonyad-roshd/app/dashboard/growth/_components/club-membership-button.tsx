'use client'

import { Loader2 } from 'lucide-react'
import { Button } from '@atlas/ui'
import { useClubMembership } from '@/hooks/use-roshdaneh'

export function ClubMembershipButton({ clubId, joined, disabled }: { clubId: string; joined: boolean; disabled?: boolean }) {
  const { mutate, isPending } = useClubMembership()
  return (
    <Button
      variant={joined ? 'outline' : 'primary'}
      size="sm"
      disabled={isPending || (disabled && !joined)}
      onClick={() => mutate({ clubId, joined })}
    >
      {isPending && <Loader2 className="me-1 size-3.5 animate-spin" />}
      {joined ? 'خروج از باشگاه' : disabled ? 'ظرفیت تکمیل' : 'عضویت'}
    </Button>
  )
}
