'use client'

import { Badge } from '@/components/ui/badge'
import { formatCurrency } from '@/lib/utils'

interface PersonnelCreditBannerProps {
  monthlyLimit?: number
  availableCredit: number
  loading?: boolean
  className?: string
}

export function PersonnelCreditBanner({
  monthlyLimit,
  availableCredit,
  loading,
  className = '',
}: PersonnelCreditBannerProps) {
  return (
    <div className={`rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="font-medium text-foreground">وضعیت اعتبار پرسنل</span>
        {loading && <span className="text-xs text-muted-foreground">در حال بارگذاری...</span>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        {monthlyLimit !== undefined && (
          <div>
            <div className="text-xs text-muted-foreground mb-0.5">سقف ماهانه</div>
            <div className="font-medium">{formatCurrency(monthlyLimit)}</div>
          </div>
        )}
        <div className={monthlyLimit !== undefined ? '' : 'sm:col-span-2'}>
          <div className="text-xs text-muted-foreground mb-0.5">اعتبار باقیمانده</div>
          <div className="flex items-center gap-2">
            <span
              className={`font-medium ${availableCredit > 0 ? 'text-success' : 'text-destructive'}`}
            >
              {formatCurrency(availableCredit)}
            </span>
            {!loading && availableCredit <= 0 && (
              <Badge variant="destructive" className="text-xs">
                اعتبار کافی نیست
              </Badge>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
