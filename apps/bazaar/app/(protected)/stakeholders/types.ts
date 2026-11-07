// فاز ۱۷ گام ۴ — ذی‌نفعان و دفتر سرمایه.
export type StakeholderKind = 'PARTNER' | 'INVESTOR'

export type CapitalMoveKind =
  | 'CONTRIBUTION'
  | 'WITHDRAWAL'
  | 'CREDIT_OPEN'
  | 'CREDIT_CLOSE'
  | 'PROFIT_RETAINED'
  | 'PROFIT_PAID'
  | 'LOSS_ABSORBED'
  | 'ADJUSTMENT'

export interface StakeholderRow {
  id: string
  name: string
  kind: StakeholderKind
  managementSharePercent: number
  title: string | null
  phone: string | null
  userId: string | null
  isActive: boolean
  createdAt: string
  /** جمع همهٔ CapitalMove‌های این شخص — سند بخش ۲: مانده = جمع حرکت‌ها */
  capitalBalance: number
}

export interface CapitalLedgerRow {
  id: string
  kind: CapitalMoveKind
  amount: number
  /** ⚠️ تاریخ رویداد، نه تاریخ ثبت — مبنای وزن زمانی (تلهٔ ۶-۵) */
  occurredAt: string
  createdAt: string
  note: string | null
  balanceAfter: number
  purchaseInvoice?: { id: string; number: string } | null
  paymentOut?: { id: string; paidAt: string; method: string } | null
  createdBy?: { name: string }
}

export interface StakeholderListResponse {
  success: true
  data: { items: StakeholderRow[] }
}

export interface CapitalLedgerResponse {
  success: true
  data: { stakeholder: StakeholderRow; moves: CapitalLedgerRow[]; capitalBalance: number }
}

export interface StakeholderPayload {
  name: string
  kind: StakeholderKind
  managementSharePercent?: number
  title?: string | null
  phone?: string | null
}

export const CAPITAL_MOVE_LABEL: Record<CapitalMoveKind, string> = {
  CONTRIBUTION: 'آوردهٔ نقدی',
  WITHDRAWAL: 'برداشت',
  CREDIT_OPEN: 'آوردهٔ اعتباری',
  CREDIT_CLOSE: 'تسویهٔ اعتباری',
  PROFIT_RETAINED: 'سود انباشته',
  PROFIT_PAID: 'سود پرداخت‌شده',
  LOSS_ABSORBED: 'سهم زیان',
  ADJUSTMENT: 'اصلاح دستی',
}

// ─── فاز ۱۷ گام ۵ — تنظیمات تقسیم سود (کارت ۱۱) ──────────────────────────

export type LossBearing = 'CAPITAL_ONLY' | 'SAME_AS_PROFIT'

export interface ProfitShareSettingData {
  /** وجود ردیف در DB — اگر false باشد پیش‌فرض‌ها نمایش داده می‌شوند */
  exists: boolean
  /** درصد سود خالص که به استخر سرمایه تعلق می‌گیرد (پیش‌فرض ۴۰) */
  capitalSharePercent: number
  /** نحوهٔ تحمل زیان — پیش‌فرض CAPITAL_ONLY (تصمیم سعید بند ۶-۴) */
  lossBearing: LossBearing
  /** آیا سود انباشته در وزن سرمایه حساب می‌شود — پیش‌فرض true (ق۱۱) */
  retainedProfitEarnsCapitalReturn: boolean
}

export interface ProfitShareSettingResponse {
  success: true
  data: ProfitShareSettingData
}

export interface ProfitShareSettingPayload {
  capitalSharePercent: number
  lossBearing: LossBearing
  retainedProfitEarnsCapitalReturn: boolean
}
