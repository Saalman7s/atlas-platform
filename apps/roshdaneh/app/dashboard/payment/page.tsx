'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { CreditCard, ChevronLeft, CheckCircle, Receipt } from 'lucide-react'

interface Payment {
  id: string
  title: string
  amount: number
  date: string
  status: 'paid' | 'pending' | 'failed'
}

const payments: Payment[] = [
  { id: '1', title: 'هزینهٔ اعتکاف', amount: 500000, date: '۱۵ تیر', status: 'paid' },
  { id: '2', title: 'هزینهٔ اردو', amount: 300000, date: '۱۰ تیر', status: 'pending' },
  { id: '3', title: 'کمک به مؤسسه', amount: 100000, date: '۵ تیر', status: 'paid' },
]

const statusLabel = (s: string) => {
  if (s === 'paid') return 'پرداخت شده'
  if (s === 'pending') return 'در انتظار'
  return 'ناموفق'
}

const statusColor = (s: string) => {
  if (s === 'paid') return 'text-emerald-500 bg-emerald-500/10'
  if (s === 'pending') return 'text-amber-500 bg-amber-500/10'
  return 'text-red-500 bg-red-500/10'
}

export default function PaymentPage() {
  const [showPay, setShowPay] = useState(false)

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">پرداخت‌ها</h1>
      </div>

      <Button variant="secondary" className="w-full" onClick={() => setShowPay(!showPay)}>
        <CreditCard className="h-4 w-4 ml-1" /> پرداخت جدید
      </Button>

      {showPay && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <h3 className="font-bold">پرداخت جدید</h3>
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="عنوان"
            />
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              placeholder="مبلغ (تومان)"
              type="number"
            />
            <Button className="w-full">
              <CreditCard className="h-4 w-4 ml-1" /> پرداخت
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="space-y-2">
        {payments.map((p) => (
          <Card key={p.id}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Receipt className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">{p.title}</p>
                <p className="text-xs text-muted-foreground">{p.date}</p>
              </div>
              <div className="text-left">
                <p className="font-bold text-sm">{p.amount.toLocaleString('fa-IR')} تومان</p>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColor(p.status)}`}>
                  {statusLabel(p.status)}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
