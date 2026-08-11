'use client'

import { useState } from 'react'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { EventFormSheet, type EventMealDefaults } from './event-form-sheet'

export function NewEventButton({
  defaultCardStart,
  defaultCardCount,
  defaultKhademCardStart,
  defaultKhademCardCount,
  defaultMeals,
}: {
  defaultCardStart?: number
  defaultCardCount?: number
  defaultKhademCardStart?: number
  defaultKhademCardCount?: number
  defaultMeals?: EventMealDefaults
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <KeenIcon icon="plus" className="me-2" />
        دوره‌ی جدید
      </Button>
      <EventFormSheet
        open={open}
        onOpenChange={setOpen}
        defaultCardStart={defaultCardStart}
        defaultCardCount={defaultCardCount}
        defaultKhademCardStart={defaultKhademCardStart}
        defaultKhademCardCount={defaultKhademCardCount}
        defaultMeals={defaultMeals}
      />
    </>
  )
}
