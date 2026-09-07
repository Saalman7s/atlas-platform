'use client'

import { useState } from 'react'
import { Button, KeenIcon } from '@atlas/ui'
import { SupplierFormSheet } from './supplier-form-sheet'

export function NewSupplierButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="mono" onClick={() => setOpen(true)}>
        <KeenIcon icon="plus" className="size-4" />
        تأمین‌کنندهٔ جدید
      </Button>
      <SupplierFormSheet mode="new" open={open} onOpenChange={setOpen} />
    </>
  )
}
