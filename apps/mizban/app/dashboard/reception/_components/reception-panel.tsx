// Source: apps/etebar/app/dashboard/contracts/_components/contracts-table.tsx (ساختار Card + فرم)
'use client'

import { useRef, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { nationalCodeSchema } from '@/lib/validations/reception'
import { useLookupNationalCode } from '@/hooks/use-reception'
import { CameraScanDialog } from '@/components/common/camera-scan-dialog'
import { ExistingGroupCard } from './existing-group-card'
import { SupervisorForm } from './supervisor-form'
import { CardHeader } from '@atlas/ui'

type Prefill = {
  firstName: string
  lastName: string
  gender: string
  ageGroup: string
  mobile: string
  province: string
  city: string
  address: string
  idDocType: string
} | null

type LookupResult = {
  found: boolean
  group: { id: string; code: number; supervisor: unknown; members: unknown[] } | null
  prefill?: Prefill
  justCreated?: boolean
}

export function ReceptionPanel({ enableCameraScan }: { enableCameraScan: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [nationalCode, setNationalCode] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)
  const [result, setResult] = useState<LookupResult | null>(null)
  const [scanOpen, setScanOpen] = useState(false)
  const lookupMutation = useLookupNationalCode()

  function reset() {
    setNationalCode('')
    setInputError(null)
    setResult(null)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  async function handleSearch() {
    const parsed = nationalCodeSchema.safeParse(nationalCode)
    if (!parsed.success) {
      setInputError(parsed.error.issues[0]?.message ?? 'کد ملی نامعتبر است')
      return
    }
    setInputError(null)
    const res = await lookupMutation.mutateAsync({ nationalCode: parsed.data })
    setResult(res.data)
  }

  function handleScanned(text: string) {
    const digits = text.replace(/\D/g, '')
    setNationalCode(digits || text)
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>کد ملی سرپرست</CardHeader>
        <CardContent>
          <div className="max-w-sm space-y-1.5">
            <Label htmlFor="nationalCode"></Label>
            <div className="flex items-center gap-2">
              <Input
                id="nationalCode"
                ref={inputRef}
                autoFocus
                inputMode="numeric"
                maxLength={10}
                placeholder="اسکن یا تایپ کد ملی"
                value={nationalCode}
                disabled={!!result}
                onChange={(e) => setNationalCode(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleSearch()
                  }
                }}
              />
              {result ? (
                <Button type="button" variant="outline" onClick={reset}>
                  <KeenIcon icon="arrows-circle" className="me-1 text-xs" />
                  جست‌وجوی جدید
                </Button>
              ) : (
                <>
                  <Button type="button" variant="primary" disabled={lookupMutation.isPending} onClick={handleSearch}>
                    <KeenIcon icon="search-list" className="me-1 text-xs" />
                    جست‌وجو
                  </Button>
                  {enableCameraScan && (
                    <Button type="button" variant="outline" onClick={() => setScanOpen(true)}>
                      <KeenIcon icon="camera" className="me-1 text-xs" />
                      اسکن با دوربین
                    </Button>
                  )}
                </>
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
          title="اسکن کد ملی با دوربین"
          onDetected={handleScanned}
        />
      )}

      {result?.found && result.group && (
        <ExistingGroupCard group={result.group} justCreated={result.justCreated} />
      )}

      {result && !result.found && (
        <SupervisorForm
          nationalCode={nationalCode}
          prefill={result.prefill ?? null}
          onSuccess={(group) => setResult({ found: true, group, justCreated: true })}
        />
      )}
    </div>
  )
}
