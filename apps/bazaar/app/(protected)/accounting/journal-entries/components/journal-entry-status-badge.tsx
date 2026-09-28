// فاز ۲۴ گام ۲ / کارت ۱۶ — نشان وضعیت سند حسابداری.
// Source: apps/bazaar/app/(protected)/accounting/fiscal-year/components/fiscal-year-list.tsx (الگوی Badge)
'use client'

import { Badge } from '@atlas/ui'
import { JOURNAL_ENTRY_STATUS_LABELS } from '@/lib/accounting/journal/status'
import type { JournalEntryStatus } from '../types'

const STATUS_VARIANT: Record<JournalEntryStatus, 'secondary' | 'info' | 'warning' | 'success'> = {
  DRAFT: 'secondary',
  REVIEWED: 'info',
  APPROVED: 'warning',
  FINALIZED: 'success',
}

interface JournalEntryStatusBadgeProps {
  status: JournalEntryStatus
}

export function JournalEntryStatusBadge({ status }: JournalEntryStatusBadgeProps) {
  return (
    <Badge variant={STATUS_VARIANT[status]} appearance="light" size="sm">
      {JOURNAL_ENTRY_STATUS_LABELS[status]}
    </Badge>
  )
}
