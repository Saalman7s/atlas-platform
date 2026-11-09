// New (ت۸: `WaybillStatus` / `FreightMode` / `DiscrepancyKind` / `SmsStatus` are schema enums, so
// their Persian captions and badge colours need exactly one home). Source of the label+variant
// shape: apps/etebar/lib/constants/introduction.ts (`introductionStatusLabels` /
// `introductionStatusVariants`), which is how every etebar table renders an enum.
//
// Deliberately a plain `.ts` with no JSX and no React import: the list table (client), the detail
// panels (server) and any later report page all need the same captions, and a module that stays
// server/client-neutral can be imported from either side.
import type {
  DiscrepancyKind,
  FreightMode,
  Role,
  SmsStatus,
  WaybillStatus,
} from '@prisma/barname-client'

/** Badge `variant` values that actually exist in `@atlas/ui` (`badge.tsx:24-33`). */
type BadgeVariant = 'primary' | 'secondary' | 'success' | 'warning' | 'info' | 'outline' | 'destructive'

export const waybillStatusLabels: Record<WaybillStatus, string> = {
  REGISTERED: 'ثبت‌شده',
  IN_TRANSIT: 'در مسیر',
  AWAITING_DISTRIBUTION: 'در انتظار توزیع',
  DELIVERED: 'تحویل‌شده',
  SHORTAGE: 'کسری',
  LOST: 'مفقودی',
  CLOSED: 'بسته‌شده',
}

export const waybillStatusVariants: Record<WaybillStatus, BadgeVariant> = {
  REGISTERED: 'secondary',
  IN_TRANSIT: 'info',
  AWAITING_DISTRIBUTION: 'warning',
  DELIVERED: 'success',
  SHORTAGE: 'warning',
  LOST: 'destructive',
  CLOSED: 'outline',
}

/** The order the status machine runs in (ت۸) — used for the filter list, not for sorting rows. */
export const WAYBILL_STATUS_ORDER: readonly WaybillStatus[] = [
  'REGISTERED',
  'IN_TRANSIT',
  'AWAITING_DISTRIBUTION',
  'DELIVERED',
  'SHORTAGE',
  'LOST',
  'CLOSED',
]

export const freightModeLabels: Record<FreightMode, string> = {
  PREPAID: 'پیش‌کرایه',
  COLLECT: 'پس‌کرایه',
}

export const discrepancyKindLabels: Record<DiscrepancyKind, string> = {
  SHORTAGE: 'کسری',
  LOST: 'مفقودی',
}

export const discrepancyKindVariants: Record<DiscrepancyKind, BadgeVariant> = {
  SHORTAGE: 'warning',
  LOST: 'destructive',
}

export const smsStatusLabels: Record<SmsStatus, string> = {
  QUEUED: 'در صف',
  SENT: 'ارسال‌شده',
  FAILED: 'ناموفق',
}

export const smsStatusVariants: Record<SmsStatus, BadgeVariant> = {
  QUEUED: 'secondary',
  SENT: 'success',
  FAILED: 'destructive',
}

export const roleLabels: Record<Role, string> = {
  SYSTEM_ADMIN: 'مدیر سامانه',
  HQ_EXPERT: 'کارشناس دفتر مرکزی',
  ISSUER: 'متصدی صدور',
  CITY_AGENT: 'نماینده‌ی شهر',
}
