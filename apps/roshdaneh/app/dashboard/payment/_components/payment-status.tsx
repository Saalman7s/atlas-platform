import { Badge } from '@atlas/ui'
import { PAYMENT_STATUS_LABELS, paymentStatusVariant } from '@/bonyad/lib/payments/status'

export function PaymentStatusBadge({ status }: { status: string }) {
  const label = PAYMENT_STATUS_LABELS[status as keyof typeof PAYMENT_STATUS_LABELS] ?? status
  const variant = paymentStatusVariant(status)
  return <Badge variant={variant}>{label}</Badge>
}
