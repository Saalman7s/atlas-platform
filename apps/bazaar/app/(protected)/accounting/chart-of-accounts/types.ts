// فاز ۲۴ گام ۱ / کارت ۵ — تایپ‌های سرفصل حساب‌ها (سرویس‌گیرندهٔ توابع خالص کارت ۲).
import type { AccountLevel, AccountNature } from '@/lib/accounting/types'

export interface SubsidiaryTypeRow {
  id: string
  organizationId: string
  key: string
  name: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface AccountBindingRow {
  id: string
  subsidiaryTypeId: string
  isRequired: boolean
  subsidiaryType: SubsidiaryTypeRow
}

export interface AccountRow {
  id: string
  organizationId: string
  code: string
  name: string
  level: AccountLevel
  nature: AccountNature
  parentId: string | null
  systemKey: string | null
  isActive: boolean
  description: string | null
  createdAt: string
  updatedAt: string
  subsidiaryBindings: AccountBindingRow[]
}

/** ردیف با عمق محاسبه‌شده در درخت — برای تورفتگی نمایش (الگوی CategoryTreeRow) */
export interface AccountTreeRow extends AccountRow {
  depth: number
}

export interface AccountTreeResponse {
  success: true
  data: { items: AccountRow[]; chartVariant: string | null }
}

export interface AccountTablePagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface AccountTableResponse {
  success: true
  data: { items: AccountRow[]; pagination: AccountTablePagination }
}

export interface SubsidiaryTypeListResponse {
  success: true
  data: { items: SubsidiaryTypeRow[] }
}

export interface DefaultChartResult {
  variant: string
  accountsCreated: number
  subsidiaryTypesCreated: number
}

export interface DefaultChartResponse {
  success: true
  data: DefaultChartResult
}
