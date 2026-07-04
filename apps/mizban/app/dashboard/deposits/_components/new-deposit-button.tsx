// Source: apps/mizban/app/dashboard/tenants/_components/new-tenant-button.tsx
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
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
