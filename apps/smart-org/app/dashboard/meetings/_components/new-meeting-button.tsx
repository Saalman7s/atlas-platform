'use client'

// Source: vendor/metronic/metronic-tailwind-react-concepts/app/crm/notes/
// page-header.tsx — دکمه‌ی «New Note» که Sheet را باز می‌کند (الگوی
// درون‌مخزنی: `app/dashboard/projects/_components/new-project-button.tsx`).
//
// drift: منوی کشویی «Reports» ی سرآیند مترونیک (گزارش، خروجی CSV/Excel،
// ورود CSV) حذف نشده بلکه TODO شده — هیچ‌کدام از این خروجی‌ها هنوز وجود ندارد.
import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@atlas/ui'
import { NewMeetingSheet } from './new-meeting-sheet'
import type { MemberOption } from '../_types'

interface Props {
  members: MemberOption[]
  currentMembershipId: string
}

export function NewMeetingButton({ members, currentMembershipId }: Props) {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* TODO (مترونیک page-header.tsx): `DropdownMenu` ی «Reports» —
          «Generate/Schedule report»، «Export view as CSV/Excel»، «Import
          CSV» و سوئیچ «Enable notifications». هیچ‌یک داده یا endpoint ندارد. */}
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus /> جلسه‌ی تازه
      </Button>
      <NewMeetingSheet
        open={open}
        onOpenChange={setOpen}
        members={members}
        currentMembershipId={currentMembershipId}
      />
    </>
  )
}
