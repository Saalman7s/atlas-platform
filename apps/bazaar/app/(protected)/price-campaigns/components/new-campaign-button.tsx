'use client'

import { useState } from 'react'
import { Button, KeenIcon } from '@atlas/ui'
import { CampaignFormSheet } from './campaign-form-sheet'

export function NewCampaignButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="mono" onClick={() => setOpen(true)}>
        <KeenIcon icon="plus" className="size-4" />
        کمپین جدید
      </Button>
      <CampaignFormSheet open={open} onOpenChange={setOpen} campaign={null} />
    </>
  )
}
