// برچسب‌ها و رنگِ وضعیت‌های صفحهٔ مشتریان — یک منبع، تا فهرست و جزئیات (کارت ۰۲)
// هرگز دو اسم مختلف برای یک وضعیت نشان ندهند.
//
// Source: الگوی `constants/status.tsx` در docs/core/AGENT_TEMPLATE.md §«ساختار فایل‌های
// استاندارد» (رنگ Badge بر اساس وضعیت، جدا از جدول). این‌جا زیر `components/` نشسته
// چون مالکیت مسیرهای کارت ۰۱ همین است.
import type { BadgeProps } from '@atlas/ui'
import type {
  BalanceState,
  CustomerGroup,
  CustomerKind,
  DemoInvoiceChannel,
  DemoInvoiceStatus,
} from '../types'

type BadgeVariant = NonNullable<BadgeProps['variant']>

export const CUSTOMER_KIND_LABEL: Record<CustomerKind, string> = {
  INDIVIDUAL: 'حقیقی',
  BUSINESS: 'حقوقی',
}

export const CUSTOMER_GROUP_LABEL: Record<CustomerGroup, string> = {
  WHOLESALE: 'عمده',
  RETAIL: 'خرده',
  PARTNER: 'همکار',
}

export const CUSTOMER_GROUP_VARIANT: Record<CustomerGroup, BadgeVariant> = {
  WHOLESALE: 'primary',
  RETAIL: 'secondary',
  PARTNER: 'info',
}

export const BALANCE_STATE_LABEL: Record<BalanceState, string> = {
  DEBT: 'بدهکار',
  CREDIT: 'بستانکار',
  SETTLED: 'تسویه',
}

export const INVOICE_STATUS_LABEL: Record<DemoInvoiceStatus, string> = {
  PAID: 'پرداخت‌شده',
  PARTIAL: 'نیمه‌پرداخت',
  UNPAID: 'پرداخت‌نشده',
  PREPAID: 'علی‌الحساب',
}

export const INVOICE_STATUS_VARIANT: Record<DemoInvoiceStatus, BadgeVariant> = {
  PAID: 'success',
  PARTIAL: 'warning',
  UNPAID: 'destructive',
  PREPAID: 'info',
}

export const INVOICE_CHANNEL_LABEL: Record<DemoInvoiceChannel, string> = {
  POS: 'صندوق',
  ONLINE: 'فروشگاه اینترنتی',
  FIELD: 'بازاریاب',
}
