'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { EventFormSheet, type EventMealDefaults } from './event-form-sheet'

export function NewEventButton({
  defaultCardStart,
  defaultCardCount,
  defaultMeals,
}: {
  defaultCardStart?: number
  defaultCardCount?: number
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
        defaultMeals={defaultMeals}
      />
    </>
  )
}
