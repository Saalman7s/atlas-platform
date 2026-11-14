// کارت ۱۷ فاز ۲۷ — تست‌های خالص store-settings (بدون DB، بدون mock سشن)
import { describe, expect, it } from 'vitest'
import { DEFAULT_STORE_SETTINGS, toStoreSettings } from './store-settings'
import { DEFAULT_SELL_PRICING_SETTINGS } from './pricing/pricing-settings'

// یک ردیف نمونهٔ کامل از نوع OrganizationSettingsRow
const baseOrgRow = {
  name: 'آزمون',
  storeDisplayName: null,
  storePhone: null,
  storeAddress: null,
  receiptFooter: null,
  receiptLogoUrl: null,
  featureSponsor: false,
  featureExhibition: false,
  featureCapital: false,
  featureAccounting: false,
  featureFixedAssets: false,
  showCostCenterAsSubsidiary: false,
  displayTomanInsteadOfRial: false,
  tomanDisplayScope: 'INVOICE_AND_PRINT' as const,
  cashRoundingStep: 0,
  pricingMarkupPercent: 160,
  pricingThreshold: 1_000_000,
  pricingStepBelow: 50_000,
  pricingStepAtOrAbove: 100_000,
  activeExhibitionId: null,
  activeExhibition: null,
  defaultCategoryId: null,
  defaultCategory: null,
  defaultSupplierId: null,
  defaultSupplier: null,
  featureTracing: false,
  serialMandatoryAtSale: true,
  expiryWarnDays: 30,
  quickAddCategoryId: null,
  quickAddCategory: null,
}

describe('toStoreSettings — کارت ۱۷: چهار کلید جدید', () => {
  it('featureTracing=false را درست map می‌کند', () => {
    const s = toStoreSettings({ ...baseOrgRow, featureTracing: false })
    expect(s.featureTracing).toBe(false)
  })

  it('featureTracing=true را درست map می‌کند', () => {
    const s = toStoreSettings({ ...baseOrgRow, featureTracing: true })
    expect(s.featureTracing).toBe(true)
  })

  it('serialMandatoryAtSale=true را درست map می‌کند', () => {
    const s = toStoreSettings({ ...baseOrgRow, serialMandatoryAtSale: true })
    expect(s.serialMandatoryAtSale).toBe(true)
  })

  it('serialMandatoryAtSale=false را درست map می‌کند', () => {
    const s = toStoreSettings({ ...baseOrgRow, serialMandatoryAtSale: false })
    expect(s.serialMandatoryAtSale).toBe(false)
  })

  it('expiryWarnDays=30 را درست map می‌کند', () => {
    const s = toStoreSettings({ ...baseOrgRow, expiryWarnDays: 30 })
    expect(s.expiryWarnDays).toBe(30)
  })

  it('quickAddCategoryId=null را درست map می‌کند', () => {
    const s = toStoreSettings({ ...baseOrgRow, quickAddCategoryId: null, quickAddCategory: null })
    expect(s.quickAddCategoryId).toBeNull()
    expect(s.quickAddCategoryName).toBeNull()
  })

  it('quickAddCategoryId با نام دسته را درست map می‌کند', () => {
    const s = toStoreSettings({
      ...baseOrgRow,
      quickAddCategoryId: 'cat-99',
      quickAddCategory: { name: 'هایپرمارکت' },
    })
    expect(s.quickAddCategoryId).toBe('cat-99')
    expect(s.quickAddCategoryName).toBe('هایپرمارکت')
  })

  it('round-trip: تمام چهار کلید جدید را بدون از دست دادن برمی‌گرداند', () => {
    const row = {
      ...baseOrgRow,
      featureTracing: true,
      serialMandatoryAtSale: false,
      expiryWarnDays: 14,
      quickAddCategoryId: 'cat-42',
      quickAddCategory: { name: 'مواد غذایی' },
    }
    const s = toStoreSettings(row)
    expect(s.featureTracing).toBe(true)
    expect(s.serialMandatoryAtSale).toBe(false)
    expect(s.expiryWarnDays).toBe(14)
    expect(s.quickAddCategoryId).toBe('cat-42')
    expect(s.quickAddCategoryName).toBe('مواد غذایی')
  })
})

describe('DEFAULT_STORE_SETTINGS — پیش‌فرض‌های کارت ۱۷ هم‌تراز با ستون‌های DB', () => {
  it('featureTracing پیش‌فرض false است (Q35=الف)', () => {
    expect(DEFAULT_STORE_SETTINGS.featureTracing).toBe(false)
  })

  it('serialMandatoryAtSale پیش‌فرض true است (Q30-ب=۱-الف)', () => {
    expect(DEFAULT_STORE_SETTINGS.serialMandatoryAtSale).toBe(true)
  })

  it('expiryWarnDays پیش‌فرض 30 است (Q31-ج=الف)', () => {
    expect(DEFAULT_STORE_SETTINGS.expiryWarnDays).toBe(30)
  })

  it('quickAddCategoryId پیش‌فرض null است', () => {
    expect(DEFAULT_STORE_SETTINGS.quickAddCategoryId).toBeNull()
  })

  it('quickAddCategoryName پیش‌فرض null است', () => {
    expect(DEFAULT_STORE_SETTINGS.quickAddCategoryName).toBeNull()
  })

  it('پیش‌فرض‌های pricing هنوز هم‌راستا با DEFAULT_SELL_PRICING_SETTINGS هستند', () => {
    expect(DEFAULT_STORE_SETTINGS.pricingMarkupPercent).toBe(DEFAULT_SELL_PRICING_SETTINGS.markupPercent)
    expect(DEFAULT_STORE_SETTINGS.pricingThreshold).toBe(DEFAULT_SELL_PRICING_SETTINGS.threshold)
  })
})
