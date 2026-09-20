'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
  Button, Badge, Input, Label,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  EmptyState, KeenIcon,
} from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import type { Transaction, TransactionType } from '@/lib/db'

type TransactionRow = Omit<Transaction, 'occurredAt'> & { occurredAt: string | Date }

export function CaseFinancePanel({
  caseId,
  initialTransactions,
}: {
  caseId: string
  initialTransactions: Transaction[]
}) {
  const [transactions, setTransactions] = useState<TransactionRow[]>(initialTransactions)
  const [type, setType] = useState<TransactionType>('EXPENSE')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit() {
    const numericAmount = Number(amount)
    if (!numericAmount || numericAmount <= 0) {
      toast.error('مبلغ باید بزرگ‌تر از صفر باشد')
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, amount: numericAmount, description: description || undefined, caseId }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت تراکنش')
        return
      }
      toast.success('تراکنش ثبت شد')
      setTransactions((prev) => [json.transaction, ...prev])
      setAmount('')
      setDescription('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeenIcon icon="dollar" className="text-base" />
          هزینه و درآمد ساده
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="space-y-1.5">
            <Label>نوع</Label>
            <Select value={type} onValueChange={(v) => setType(v as TransactionType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="EXPENSE">هزینه</SelectItem>
                <SelectItem value="INCOME">درآمد</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>مبلغ (ریال)</Label>
            <Input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} dir="ltr" />
          </div>
          <div className="space-y-1.5 sm:col-span-1">
            <Label>توضیح (اختیاری)</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <Button variant="primary" disabled={busy} onClick={submit}>ثبت</Button>
        </div>

        {transactions.length === 0 ? (
          <EmptyState art="finance" title="تراکنشی ثبت نشده" description="هزینه یا درآمد این پرونده را ثبت کنید." />
        ) : (
          <div className="space-y-2">
            {transactions.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-md border border-border p-2.5 text-sm">
                <div>
                  <div className="font-medium">{t.description || '—'}</div>
                  <div className="text-xs text-muted-foreground">{toJalali(t.occurredAt)}</div>
                </div>
                <Badge variant={t.type === 'INCOME' ? 'success' : 'destructive'}>
                  {t.type === 'INCOME' ? '+' : '−'} {t.amount.toLocaleString('fa-IR')} ریال
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
