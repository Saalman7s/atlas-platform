// Source: apps/mizban/app/dashboard/users/_components/new-user-button.tsx
'use client'

import { useState } from 'react'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { TenantFormDialog } from './tenant-form-dialog'

export function NewTenantButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <KeenIcon icon="plus" className="me-2" />
        مستأجر جدید
      </Button>
      <TenantFormDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
