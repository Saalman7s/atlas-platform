// Source: apps/mizban/app/dashboard/reception/_components/reception-panel.tsx
'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Label } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Alert, AlertDescription, AlertTitle } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { toJalaliDateTime } from '@atlas/persian-date'
import { cardNumberSchema } from '@/bonyad/lib/hosting/validations/gate'
import { useRegisterEntry, useScanCard } from '@/bonyad/hooks/use-gate'
import { CameraScanDialog } from '@/bonyad/components/common/camera-scan-dialog'
import { GateExitDialog } from './gate-exit-dialog'
import { EntriesTable } from './entries-table'

type EntryPerson = {
  firstName: string
  lastName: string
  gender: string
  isSupervisor: boolean
  personType: string
  group: { code: number } | null
  khademDepartment: { id: string; name: string; parentId: string | null } | null
} | null

type EntryResult = {
  id: string
  cardNumber: number
  enteredAt: string
  person: EntryPerson
}

type ExitChoiceState = {
  cardNumber: number
  person: {
    id: string
    firstName: string
    lastName: string
    isSupervisor: boolean
    gender: string
  }
  group: {
    id: string
    supervisor: { id: string; firstName: string; lastName: string; isSupervisor: boolean; status: string } | null
    members: { id: string; firstName: string; lastName: string; isSupervisor: boolean; status: string }[]
  } | null
}

export function GatePanel({ enableCameraScan }: { enableCameraScan: boolean }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [cardNumber, setCardNumber] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const [lastEntry, setLastEntry] = useState<EntryResult | null>(null)
  const [lastError, setLastError] = useState<string | null>(null)
  const [scanOpen, setScanOpen] = useState(false)
  const [exitChoice, setExitChoice] = useState<ExitChoiceState | null>(null)
  const registerEntry = useRegisterEntry()
  const scanCard = useScanCard()

  function focusInput() {
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  async function submitCardNumber(value: string) {
    const parsed = cardNumberSchema.safeParse(value)
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? 'شماره کارت نامعتبر است')
      return
    }
    setInputError(null)
    setLastError(null)

    try {
      const scanRes = await scanCard.mutateAsync({ cardNumber: parsed.data })

      if (scanRes.data.action === 'EXIT_CHOICE') {
        setExitChoice({ cardNumber: parsed.data, person: scanRes.data.person, group: scanRes.data.group })
        setCardNumber('')
        return
      }

      const res = await registerEntry.mutateAsync({ cardNumber: parsed.data })
      const entry: EntryResult = { ...res.data.entry, person: res.data.person }
      setLastEntry(entry)
      setCardNumber('')
    } catch (e) {
      setLastEntry(null)
      setLastError(e instanceof Error ? e.message : 'خطا در ثبت ورود')
    } finally {
      focusInput()
    }
  }

  function handleSubmit() {
    return submitCardNumber(cardNumber)
  }

  function handleScanned(text: string) {
    const digits = text.replace(/\D/g, '')
    setCardNumber(digits)
    submitCardNumber(digits)
  }

  function handleExitDone() {
    setExitChoice(null)
    setCardNumber('')
    router.refresh()
    focusInput()
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>شماره کارت تردد</CardHeader>
        <CardContent>
          <div className="max-w-sm space-y-1.5">
            <Label htmlFor="cardNumber"></Label>
            <div className="flex items-center gap-2">
              <Input
                id="cardNumber"
                ref={inputRef}
                autoFocus
                inputMode="numeric"
                placeholder="اسکن یا تایپ شماره کارت"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleSubmit()
                  }
                }}
              />
              <Button type="button" variant="primary" disabled={scanCard.isPending || registerEntry.isPending} onClick={handleSubmit}>
                <KeenIcon icon="scan-barcode" className="me-1 text-xs" />
                ثبت تردد
              </Button>
              {enableCameraScan && (
                <Button type="button" variant="outline" onClick={() => setScanOpen(true)}>
                  <KeenIcon icon="camera" className="me-1 text-xs" />
                  اسکن با دوربین
                </Button>
              )}
            </div>
            {inputError && <p className="text-destructive text-xs mt-1">{inputError}</p>}
          </div>
        </CardContent>
      </Card>

      {enableCameraScan && (
        <CameraScanDialog
          open={scanOpen}
          onOpenChange={setScanOpen}
          title="اسکن شماره کارت با دوربین"
          onDetected={handleScanned}
        />
      )}

      {exitChoice && (
        <GateExitDialog
          open={exitChoice !== null}
          onOpenChange={(o) => !o && handleExitDone()}
          cardNumber={exitChoice.cardNumber}
          person={exitChoice.person}
          group={exitChoice.group}
          onDone={handleExitDone}
        />
      )}

      {lastEntry && (
        <Alert variant="success">
          <AlertTitle>
            ورود ثبت شد — کارت #{lastEntry.cardNumber}
            {lastEntry.person && (
              <span className="font-normal">
                {' '}
                — {lastEntry.person.firstName} {lastEntry.person.lastName}
                {lastEntry.person.isSupervisor ? ' (سرپرست)' : ''}
                {lastEntry.person.group ? ` — گروه شماره ${lastEntry.person.group.code}` : ''}
                {lastEntry.person.personType === 'KHADEM' && lastEntry.person.khademDepartment
                  ? ` — خادم بخش ${lastEntry.person.khademDepartment.name}`
                  : ''}
              </span>
            )}
          </AlertTitle>
          <AlertDescription>{toJalaliDateTime(lastEntry.enteredAt)}</AlertDescription>
        </Alert>
      )}

      {lastError && (
        <Alert variant="destructive">
          <AlertTitle>ثبت تردد ناموفق بود</AlertTitle>
          <AlertDescription>{lastError}</AlertDescription>
        </Alert>
      )}

      <EntriesTable />
    </div>
  )
}
