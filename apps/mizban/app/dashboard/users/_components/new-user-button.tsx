// Source: apps/mizban/app/dashboard/events/_components/new-event-button.tsx
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { UserFormDialog } from './user-form-dialog'

export function NewUserButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <KeenIcon icon="plus" className="me-2" />
        کاربر جدید
      </Button>
      <UserFormDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
