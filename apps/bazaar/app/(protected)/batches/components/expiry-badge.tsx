// فاز ۲۷ کارت ۲۴ — نشان فارسی وضعیت انقضا، یک‌دست در هر چهار صفحه.
//
// 🔴 طبقه‌بندی این‌جا دوباره حساب نمی‌شود: `status` از سرور می‌آید (کارت ۰۹،
// `classifyBatch`). این کامپوننت فقط رنگ و واژه می‌دهد. یک حساب دوم سمت کلاینت
// یعنی صفحه و صندوق می‌توانند سر یک پارتی با هم اختلاف پیدا کنند.
'use client'

import { Badge } from '@atlas/ui'
import type { BatchExpiryStatus } from '../types'

const LABEL: Record<BatchExpiryStatus, string> = {
  OK: 'سالم',
  NEAR_EXPIRY: 'نزدیک انقضا',
  EXPIRED: 'منقضی',
}

const VARIANT: Record<BatchExpiryStatus, 'success' | 'warning' | 'destructive'> = {
  OK: 'success',
  NEAR_EXPIRY: 'warning',
  EXPIRED: 'destructive',
}

export function ExpiryBadge({ status }: { status: BatchExpiryStatus }) {
  return (
    <Badge variant={VARIANT[status]} appearance="light" size="sm">
      {LABEL[status]}
    </Badge>
  )
}

/**
 * متن «چند روز» — همان عددی که کارت می‌خواهد دیده شود تا فروشنده بفهمد «۳۰» از
 * کجا آمده. پارتی بی‌انقضا عدد ندارد و «بدون انقضا» می‌گیرد، نه «۰ روز».
 */
export function expiryDaysLabel(days: number | null): string {
  if (days === null) return 'بدون انقضا'
  if (days === 0) return 'همین امروز'
  if (days < 0) return `${Math.abs(days).toLocaleString('fa-IR')} روز گذشته`
  return `${days.toLocaleString('fa-IR')} روز مانده`
}
