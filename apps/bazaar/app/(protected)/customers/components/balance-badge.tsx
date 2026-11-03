// نشان مانده حساب — بدهکار / بستانکار / تسویه.
//
// Source: customers/components/customers-table.tsx (نسخهٔ پیشین همین صفحه — در همین
// کامیت جایش را به این فهرست داد؛ مانده را با Badge warning/success نشان می‌داد) و
// سلول مانده در apps/bazaar/app/(protected)/suppliers/components/supplier-list.tsx.
// تفاوت: حالت «بستانکار» (مانده منفی) هم دارد، که نسخهٔ پیشین نداشت.
//
// کارت ۰۹ ریال: این برگ تا پیش از این 'use client' نداشت و PACK §۴ آن را یکی از
// سه صدازنندهٔ «غیرکلاینت» می‌شمارد. ولی هر دو صدازننده‌اش در
// customers/components/customer-list.tsx اند که خودش 'use client' است — یعنی این
// کامپوننت در عمل هیچ‌وقت سمت سرور رندر نمی‌شود و این دایرکتیو مرز کلاینت تازه‌ای
// نمی‌سازد، فقط اجازهٔ hook می‌دهد. جایگزینش (گرفتن `display` به‌صورت prop) هر
// صدازنندهٔ آینده را مجبور می‌کرد یک prop نمایشی را دست‌به‌دست کند تا واحد درست شود؛
// فراموش‌کردنش خطای خاموش بود. یکی از این دو انتخاب شد، نه هر دو.
'use client'

import { Badge } from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { BALANCE_STATE_LABEL } from './labels'

interface BalanceBadgeProps {
  /** مثبت: مشتری به ما بدهکار است · منفی: علی‌الحساب نزد ما دارد · صفر: تسویه */
  balance: number
  size?: 'sm' | 'md' | 'lg'
}

export function BalanceBadge({ balance, size = 'sm' }: BalanceBadgeProps) {
  const { formatMoney: fmt } = useMoney()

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
      <span className="font-mono">{fmt(Math.abs(balance))}</span>
    </Badge>
  )
}
