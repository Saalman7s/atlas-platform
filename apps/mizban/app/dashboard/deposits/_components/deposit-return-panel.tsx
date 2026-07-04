// Source: apps/mizban/app/dashboard/reception/_components/reception-panel.tsx
'use client'

import { useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { useReturnDeposit, useSearchDeposits } from '@/hooks/use-deposits'

type DepositItem = { id: string; title: string; quantity: number; note: string | null }
type StoredDeposit = {
  id: string
  receiptNumber: number
  depositorName: string
  depositorNc: string | null
  cardNumber: number | null
  phone: string | null
  items: DepositItem[]
}

export function DepositReturnPanel() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<StoredDeposit[] | null>(null)
  const searchMutation = useSearchDeposits()
  const returnMutation = useReturnDeposit()

  async function handleSearch() {
    if (!query.trim()) return
    const res = await searchMutation.mutateAsync({ query: query.trim() })
    setResults(res.data)
  }

  async function handleReturn(id: string) {
    await returnMutation.mutateAsync(id)
    setResults((prev) => (prev ? prev.filter((d) => d.id !== id) : prev))
  }

  function reset() {
    setQuery('')
    setResults(null)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>بازگشت امانت</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="max-w-sm space-y-1.5">
          <Label htmlFor="depositSearch">شماره قبض / شماره کارت / کد ملی</Label>
          <div className="flex items-center gap-2">
            <Input
              id="depositSearch"
              ref={inputRef}
              placeholder="جست‌وجو"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleSearch()
                }
              }}
            />
            <Button type="button" variant="primary" disabled={searchMutation.isPending} onClick={handleSearch}>
              <KeenIcon icon="search-list" className="me-1 text-xs" />
              جست‌وجو
            </Button>
            {results && (
              <Button type="button" variant="outline" onClick={reset}>
                <KeenIcon icon="arrows-circle" className="me-1 text-xs" />
                جست‌وجوی جدید
              </Button>
            )}
          </div>
        </div>

        {results && results.length === 0 && (
          <p className="text-sm text-muted-foreground">هیچ قبض امانت فعالی با این مشخصات یافت نشد.</p>
        )}

        {results && results.length > 0 && (
          <div className="space-y-3">
            {results.map((deposit) => (
              <div key={deposit.id} className="rounded-md border border-border p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">
                      قبض شماره {deposit.receiptNumber} — {deposit.depositorName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        deposit.cardNumber ? `کارت #${deposit.cardNumber}` : null,
                        deposit.depositorNc ? `کد ملی ${deposit.depositorNc}` : null,
                        deposit.phone ?? null,
                      ]
                        .filter(Boolean)
                        .join(' | ')}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={returnMutation.isPending}
                    onClick={() => handleReturn(deposit.id)}
                  >
                    <KeenIcon icon="check-circle" className="me-1 text-xs" />
                    بازگشت امانت
                  </Button>
                </div>
                <ul className="text-sm text-muted-foreground list-disc ps-4">
                  {deposit.items.map((item) => (
                    <li key={item.id}>
                      {item.title} × {item.quantity}
                      {item.note ? ` (${item.note})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
