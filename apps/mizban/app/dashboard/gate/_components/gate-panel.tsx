// Source: apps/mizban/app/dashboard/reception/_components/reception-panel.tsx
'use client'

import { useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { KeenIcon } from '@/components/ui/keenicons'
import { toJalaliDateTime } from '@atlas/persian-date'
import { genderLabels } from '@/lib/constants/person'
import { cardNumberSchema } from '@/lib/validations/gate'
import { useRegisterEntry } from '@/hooks/use-gate'
import { CameraScanDialog } from '@/components/common/camera-scan-dialog'

type EntryPerson = {
  firstName: string
  lastName: string
  gender: string
  isSupervisor: boolean
  group: { code: number } | null
} | null

type EntryResult = {
  id: string
  cardNumber: number
  enteredAt: string
  person: EntryPerson
}

export function GatePanel({ eventName, enableCameraScan }: { eventName: string; enableCameraScan: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [cardNumber, setCardNumber] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const [lastEntry, setLastEntry] = useState<EntryResult | null>(null)
  const [lastError, setLastError] = useState<string | null>(null)
  const [history, setHistory] = useState<EntryResult[]>([])
  const [scanOpen, setScanOpen] = useState(false)
  const registerEntry = useRegisterEntry()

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
    try {
      const res = await registerEntry.mutateAsync({ cardNumber: parsed.data })
      const entry: EntryResult = { ...res.data.entry, person: res.data.person }
      setLastEntry(entry)
      setLastError(null)
      setHistory((h) => [entry, ...h].slice(0, 10))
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

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>دوره‌ی جاری: {eventName}</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent>
          <div className="max-w-sm space-y-1.5">
            <Label htmlFor="cardNumber">شماره کارت تردد</Label>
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
              <Button type="button" variant="primary" disabled={registerEntry.isPending} onClick={handleSubmit}>
                <KeenIcon icon="scan-barcode" className="me-1 text-xs" />
                ثبت ورود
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
              </span>
            )}
          </AlertTitle>
          <AlertDescription>{toJalaliDateTime(lastEntry.enteredAt)}</AlertDescription>
        </Alert>
      )}

      {lastError && (
        <Alert variant="destructive">
          <AlertTitle>ثبت ورود ناموفق بود</AlertTitle>
          <AlertDescription>{lastError}</AlertDescription>
        </Alert>
      )}

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>آخرین ورودهای این نشست</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5 text-sm">
              {history.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-border px-3 py-2"
                >
                  <Badge variant="primary">کارت #{entry.cardNumber}</Badge>
                  {entry.person ? (
                    <>
                      <span className="font-medium">
                        {entry.person.firstName} {entry.person.lastName}
                      </span>
                      <Badge variant="secondary">{genderLabels[entry.person.gender]}</Badge>
                      {entry.person.group && (
                        <span className="text-muted-foreground">گروه شماره {entry.person.group.code}</span>
                      )}
                    </>
                  ) : (
                    <span className="text-muted-foreground">بدون فرد مرتبط</span>
                  )}
                  <span className="text-muted-foreground text-xs">{toJalaliDateTime(entry.enteredAt)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
