// Source: apps/smart-org/app/dashboard/users/_components/new-user-button.tsx
// (همان الگو، ولی Sheet به‌جای Dialog — منبع مترونیک ی فهرست، new-company-sheet).
'use client'

import { useState } from 'react'
import { Button, KeenIcon } from '@atlas/ui'
import { NewProjectSheet } from './new-project-sheet'

export function NewProjectButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <KeenIcon icon="plus" className="me-2" />
        پروژه‌ی تازه
      </Button>
      <NewProjectSheet open={open} onOpenChange={setOpen} />
    </>
  )
}
