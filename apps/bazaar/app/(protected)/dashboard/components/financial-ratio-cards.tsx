'use client'

// نسبت‌های مالی — بک‌اند ندارد، نمونه با نشان «به‌زودی» روی خود کارت (بخش ۸ سند: مرز داده).
import { Card, CardContent, ComingSoonBadge } from '@atlas/ui'
import { sampleFinancialRatios } from '@/lib/sample-data'

export function FinancialRatioCards() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {sampleFinancialRatios.map((ratio) => (
        <Card key={ratio.label}>
          <CardContent className="p-4">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs text-muted-foreground">{ratio.label}</span>
              <ComingSoonBadge expectedSprint="۲۴" />
            </div>
            <div className="mt-2 text-lg font-semibold font-mono text-foreground">{ratio.value}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">{ratio.hint}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
