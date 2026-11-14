// کارت ۱۷ فاز ۲۷ — تست‌های طرح Zod مربوط به settingsUpdateSchema (بدون DB، بدون mock سشن)
//
// تست Q37=الف از طریق بررسی اینکه { featureTracing: false } تنها یک کلید را
// شامل می‌شود (بدون هیچ کلید دیگری اضافه‌شده‌ای) — این همان شکل observable قانون
// «یک boolean می‌نویسد و بس» است.
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

// طرح را مستقیماً باز می‌سازیم (همان منطق route.ts) تا از import مسیر Next نیازی نباشد
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional()

const settingsUpdateSchema = z.object({
  storeDisplayName: optionalText(120),
  storePhone: optionalText(40),
  storeAddress: optionalText(300),
  receiptFooter: optionalText(300),
  receiptLogoUrl: optionalText(4000),
  featureSponsor: z.boolean().optional(),
  featureExhibition: z.boolean().optional(),
  featureCapital: z.boolean().optional(),
  featureAccounting: z.boolean().optional(),
  featureFixedAssets: z.boolean().optional(),
  showCostCenterAsSubsidiary: z.boolean().optional(),
  displayTomanInsteadOfRial: z.boolean().optional(),
  tomanDisplayScope: z.enum(['INVOICE_AND_PRINT', 'WHOLE_APP']).optional(),
  cashRoundingStep: z.number().int().min(0).max(1000000).optional(),
  pricingMarkupPercent: z.number().int().min(0).max(1000).optional(),
  pricingThreshold: z.number().int().min(0).optional(),
  pricingStepBelow: z.number().int().min(0).optional(),
  pricingStepAtOrAbove: z.number().int().min(0).optional(),
  activeExhibitionId: z.string().trim().transform((v) => (v === '' ? null : v)).nullable().optional(),
  defaultCategoryId: z.string().trim().transform((v) => (v === '' ? null : v)).nullable().optional(),
  defaultSupplierId: z.string().trim().transform((v) => (v === '' ? null : v)).nullable().optional(),
  featureTracing: z.boolean().optional(),
  serialMandatoryAtSale: z.boolean().optional(),
  expiryWarnDays: z
    .number()
    .int('تعداد روز هشدار انقضا باید عدد صحیح باشد')
    .min(1, 'تعداد روز هشدار انقضا باید حداقل ۱ باشد')
    .max(365, 'تعداد روز هشدار انقضا نمی‌تواند بیشتر از ۳۶۵ باشد')
    .optional(),
  quickAddCategoryId: z.string().trim().transform((v) => (v === '' ? null : v)).nullable().optional(),
})

describe('settingsUpdateSchema — کارت ۱۷: اعتبارسنجی چهار کلید جدید', () => {
  describe('expiryWarnDays — محدودهٔ ۱–۳۶۵', () => {
    it('مقدار ۳۰ را می‌پذیرد', () => {
      expect(settingsUpdateSchema.safeParse({ expiryWarnDays: 30 }).success).toBe(true)
    })

    it('مقدار ۱ (کف) را می‌پذیرد', () => {
      expect(settingsUpdateSchema.safeParse({ expiryWarnDays: 1 }).success).toBe(true)
    })

    it('مقدار ۳۶۵ (سقف) را می‌پذیرد', () => {
      expect(settingsUpdateSchema.safeParse({ expiryWarnDays: 365 }).success).toBe(true)
    })

    it('مقدار ۰ را رد می‌کند با پیام فارسی', () => {
      const result = settingsUpdateSchema.safeParse({ expiryWarnDays: 0 })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toMatch(/حداقل ۱/)
      }
    })

    it('مقدار ۴۰۰ را رد می‌کند با پیام فارسی', () => {
      const result = settingsUpdateSchema.safeParse({ expiryWarnDays: 400 })
      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error.issues[0]?.message).toMatch(/۳۶۵/)
      }
    })

    it('اعشار (1.5) را رد می‌کند', () => {
      expect(settingsUpdateSchema.safeParse({ expiryWarnDays: 1.5 }).success).toBe(false)
    })
  })

  describe('featureTracing — Q37=الف: payload تک‌کلیدی', () => {
    it('{ featureTracing: false } تنها همین کلید را در خروجی دارد', () => {
      const result = settingsUpdateSchema.safeParse({ featureTracing: false })
      expect(result.success).toBe(true)
      if (result.success) {
        // فقط featureTracing باید در data باشد — هیچ کلید دیگری نباید اضافه شده باشد
        expect(result.data).toEqual({ featureTracing: false })
      }
    })

    it('{ featureTracing: true } را می‌پذیرد', () => {
      const result = settingsUpdateSchema.safeParse({ featureTracing: true })
      expect(result.success).toBe(true)
    })
  })

  describe('quickAddCategoryId — رشتهٔ خالی به null تبدیل می‌شود', () => {
    it('رشتهٔ خالی به null تبدیل می‌شود', () => {
      const result = settingsUpdateSchema.safeParse({ quickAddCategoryId: '' })
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.quickAddCategoryId).toBeNull()
      }
    })

    it('null را می‌پذیرد', () => {
      const result = settingsUpdateSchema.safeParse({ quickAddCategoryId: null })
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.quickAddCategoryId).toBeNull()
      }
    })

    it('شناسهٔ معتبر را می‌پذیرد', () => {
      const result = settingsUpdateSchema.safeParse({ quickAddCategoryId: 'cat-abc-123' })
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.quickAddCategoryId).toBe('cat-abc-123')
      }
    })
  })

  describe('serialMandatoryAtSale — boolean اختیاری', () => {
    it('true را می‌پذیرد', () => {
      expect(settingsUpdateSchema.safeParse({ serialMandatoryAtSale: true }).success).toBe(true)
    })

    it('false را می‌پذیرد', () => {
      expect(settingsUpdateSchema.safeParse({ serialMandatoryAtSale: false }).success).toBe(true)
    })
  })
})
