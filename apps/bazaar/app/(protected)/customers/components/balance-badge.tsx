// نشان مانده حساب — بدهکار / بستانکار / تسویه.
//
// Source: customers/components/customers-table.tsx (نسخهٔ پیشین همین صفحه — در همین
// کامیت جایش را به این فهرست داد؛ مانده را با Badge warning/success نشان می‌داد) و
// سلول مانده در apps/bazaar/app/(protected)/suppliers/components/supplier-list.tsx.
// تفاوت: حالت «بستانکار» (مانده منفی) هم دارد، که نسخهٔ پیشین نداشت.
import { Badge } from '@atlas/ui'
import { formatToman } from '../../products/lib/format'
import { BALANCE_STATE_LABEL } from './labels'

interface BalanceBadgeProps {
  /** مثبت: مشتری به ما بدهکار است · منفی: علی‌الحساب نزد ما دارد · صفر: تسویه */
  balance: number
  size?: 'sm' | 'md' | 'lg'
}

export function BalanceBadge({ balance, size = 'sm' }: BalanceBadgeProps) {
  if (balance === 0) {
    return (
      <Badge variant="success" appearance="light" size={size}>
        {BALANCE_STATE_LABEL.SETTLED}
      </Badge>
    )
  }

  const isDebt = balance > 0
  return (
    <Badge
      variant={isDebt ? 'destructive' : 'info'}
      appearance="light"
      size={size}
      // عنوان، واژهٔ وضعیت را برای کسی که فقط رنگ را می‌بیند هم می‌گوید
      title={isDebt ? BALANCE_STATE_LABEL.DEBT : BALANCE_STATE_LABEL.CREDIT}
    >
      {/* «بستانکار» کم‌پیش‌می‌آید و با رنگ تنها قابل‌حدس نیست، پس واژه‌اش می‌آید */}
      {!isDebt && <span>{BALANCE_STATE_LABEL.CREDIT}</span>}
      <span className="font-mono">{formatToman(Math.abs(balance))}</span>
    </Badge>
  )
}
