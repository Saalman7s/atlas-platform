'use client'

import { useMemo } from 'react'
import { calculateInstallments } from '@/lib/utils/installment'
import { formatNumber } from '@/lib/utils/format'
import { KeenIcon } from '@/components/ui/keenicons'

interface InstallmentPreviewProps {
  totalAmount: number
  installmentCount: number
  interestRate: number
  startDate: string
}

export function InstallmentPreview({ totalAmount, installmentCount, interestRate, startDate }: InstallmentPreviewProps) {
  const summary = useMemo(() => {
    if (!totalAmount || !installmentCount || !startDate) return null
    return calculateInstallments(totalAmount, installmentCount, interestRate, startDate)
  }, [totalAmount, installmentCount, interestRate, startDate])

  if (!summary || summary.rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
        <KeenIcon icon="calculator" className="text-3xl mb-2 block mx-auto opacity-30" />
        <p className="text-sm">برای مشاهده پیش‌نمایش اقساط، اطلاعات اعتبار را تکمیل کنید</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <div className="bg-muted/30 px-5 py-3 border-b border-border flex items-center justify-between flex-wrap gap-3">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <KeenIcon icon="calculator" className="text-primary" />
          پیش‌نمایش {installmentCount} قسط
        </h3>
        <div className="flex gap-4 text-xs">
          <span className="text-muted-foreground">
            اصل: <strong className="text-foreground">{formatNumber(summary.totalPrincipal)}</strong> ریال
          </span>
          <span className="text-muted-foreground">
            سود: <strong className="text-warning">{formatNumber(summary.totalInterest)}</strong> ریال
          </span>
          <span className="text-muted-foreground">
            جمع کل: <strong className="text-primary">{formatNumber(summary.totalPayment)}</strong> ریال
          </span>
        </div>
      </div>
      <div className="overflow-x-auto max-h-64 overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="bg-muted/50 sticky top-0">
            <tr>
              <th className="px-3 py-2 text-start font-medium text-muted-foreground">#</th>
              <th className="px-3 py-2 text-start font-medium text-muted-foreground">سررسید</th>
              <th className="px-3 py-2 text-start font-medium text-muted-foreground">اصل (ریال)</th>
              <th className="px-3 py-2 text-start font-medium text-muted-foreground">سود (ریال)</th>
              <th className="px-3 py-2 text-start font-medium text-muted-foreground">مبلغ قسط</th>
              <th className="px-3 py-2 text-start font-medium text-muted-foreground">مانده</th>
            </tr>
          </thead>
          <tbody>
            {summary.rows.map(row => (
              <tr key={row.number} className="border-t border-border hover:bg-muted/20">
                <td className="px-3 py-2 text-muted-foreground">{row.number}</td>
                <td className="px-3 py-2 font-mono" dir="ltr">{row.dueDate}</td>
                <td className="px-3 py-2">{formatNumber(row.principalAmount)}</td>
                <td className="px-3 py-2 text-warning">{formatNumber(row.interestAmount)}</td>
                <td className="px-3 py-2 font-semibold">{formatNumber(row.amount)}</td>
                <td className="px-3 py-2 text-muted-foreground">{formatNumber(row.remainingBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
