'use client'

// Shown when `GET /api/console/sessions` answers `404` for a user this
// page has already vetted as OWNER/PlatformAdmin (`page.tsx`'s comment) —
// the only remaining `getConsoleGate` denial reason left is an unpinned
// device (DESIGN.md §۱ decision ۶). Reuses card ۲۹'s `StepUpDialog`
// verbatim (never edited here) with `verbClass: 'read'`: a successful
// verify both opens a (unused, read needs none) unlock token AND, on a
// device with no existing cookie, pins it — `app/api/console/unlock/
// route.ts`'s own doc comment confirms enrollment happens on ANY verb
// class, not just a write one.
import { useState } from 'react'
import { Alert, AlertDescription, AlertIcon, AlertTitle, Button, Card, CardContent, KeenIcon } from '@atlas/ui'
import { StepUpDialog } from '../_security/step-up-dialog'
import { consoleStrings } from '../strings'

export function DeviceEnrollCard({ onEnrolled }: { onEnrolled: () => void }) {
  const [open, setOpen] = useState(false)

  return (
    <Card>
      <CardContent className="p-6">
        <Alert variant="warning" appearance="light" size="md">
          <AlertIcon>
            <KeenIcon icon="shield-tick" className="text-base" />
          </AlertIcon>
          <div>
            <AlertTitle dir="auto">{consoleStrings.enrollTitle}</AlertTitle>
            <AlertDescription dir="auto" className="leading-6">
              {consoleStrings.enrollBody}
            </AlertDescription>
          </div>
        </Alert>
        <div className="mt-4">
          <Button onClick={() => setOpen(true)}>{consoleStrings.enrollButton}</Button>
        </div>
      </CardContent>

      <StepUpDialog
        open={open}
        onOpenChange={setOpen}
        verbClass="read"
        onUnlocked={onEnrolled}
      />
    </Card>
  )
}
