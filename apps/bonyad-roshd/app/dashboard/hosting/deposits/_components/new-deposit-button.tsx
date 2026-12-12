// Source: apps/mizban/app/dashboard/tenants/_components/new-tenant-button.tsx
'use client'

import { useState } from 'react'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { DepositFormDialog } from './deposit-form-dialog'

export function NewDepositButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <KeenIcon icon="plus" className="me-2" />
        ثبت امانت جدید
      </Button>
      <DepositFormDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
