// Source: Inspired by vendor/metronic patterns for status badges

import { Badge } from '@/components/ui/badge'

export type ImportStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'

export const IMPORT_STATUS_LABELS: Record<ImportStatus, string> = {
  PENDING: 'در انتظار',
  PROCESSING: 'در حال پردازش',
  COMPLETED: 'تکمیل شده',
  FAILED: 'ناموفق',
}

export const IMPORT_STATUS_VARIANTS: Record<
  ImportStatus,
  'warning' | 'info' | 'success' | 'destructive'
> = {
  PENDING: 'warning',
  PROCESSING: 'info',
  COMPLETED: 'success',
  FAILED: 'destructive',
}

interface ImportStatusBadgeProps {
  status: ImportStatus
}

export function ImportStatusBadge({ status }: ImportStatusBadgeProps) {
  return (
    <Badge variant={IMPORT_STATUS_VARIANTS[status]}>
      {IMPORT_STATUS_LABELS[status]}
    </Badge>
  )
}
