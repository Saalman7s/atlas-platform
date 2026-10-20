// فاز ۲۱ کارت ۲۴ (س۳، ۰۴ ۱۴۰۵/۰۷/۲۸) — تست خالص `preflightBlocksClose`، بدون DB/
// تراکنش (الگوی reopen-period.test.ts روی acknowledgedWarningsMatch).
import { describe, expect, it } from 'vitest'
import { assertDepreciationApprovable, DepreciationApprovalNotCoveredError, preflightBlocksClose } from './close-period'
import type { PreflightFinding } from './collect-period-inputs'

const depreciationWarning: PreflightFinding = {
  code: 'DEPRECIATION_MONTHS_MISSING',
  severity: 'warning',
  message: 'استهلاک ماه‌های مهر ۱۴۰۵ هنوز اجرا نشده است — پیش از بستن دوره، استهلاک این ماه‌ها را ثبت کنید',
}

const draftInvoiceBlocker: PreflightFinding = {
  code: 'DRAFT_PURCHASE_INVOICE',
  severity: 'blocker',
  message: 'فاکتور خرید پیش‌نویس #۱ با تاریخ ۱۴۰۵/۰۷/۰۱ باید تأیید یا لغو شود',
}

describe('preflightBlocksClose', () => {
  it('هیچ یافته‌ای ⟹ رد نمی‌کند', () => {
    expect(preflightBlocksClose([], [])).toBe(false)
  })

  it('فقط warning + بدون تاییدیه ⟹ رد می‌کند', () => {
    expect(preflightBlocksClose([depreciationWarning], [])).toBe(true)
  })

  it('فقط warning + همان کد تایید شده ⟹ اجازه می‌دهد', () => {
    expect(preflightBlocksClose([depreciationWarning], ['DEPRECIATION_MONTHS_MISSING'])).toBe(false)
  })

  it('blocker + تاییدیه (حتی روی کد خودِ blocker) ⟹ همچنان رد می‌کند', () => {
    expect(preflightBlocksClose([draftInvoiceBlocker], ['DRAFT_PURCHASE_INVOICE'])).toBe(true)
  })

  it('blocker + warning، فقط warning تایید شده ⟹ رد می‌کند (blocker هیچ‌وقت با تاییدیه عبور نمی‌کند)', () => {
    expect(
      preflightBlocksClose([draftInvoiceBlocker, depreciationWarning], ['DEPRECIATION_MONTHS_MISSING']),
    ).toBe(true)
  })

  it('تاییدیهٔ کهنه برای کدی که دیگر یافته نیست ⟹ بی‌ضرر، رد نمی‌کند (کارت: «stale ack … is harmless»)', () => {
    expect(preflightBlocksClose([], ['DEPRECIATION_MONTHS_MISSING'])).toBe(false)
  })

  it('warning تایید شده + یک تاییدیهٔ کهنهٔ اضافه ⟹ باز هم اجازه می‌دهد', () => {
    expect(
      preflightBlocksClose([depreciationWarning], ['DEPRECIATION_MONTHS_MISSING', 'PRODUCT_COST_LEAK']),
    ).toBe(false)
  })
})

// فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۲الف) — approveDepreciation خالص، بدون DB/تراکنش.
describe('assertDepreciationApprovable', () => {
  it('approveDepreciation=undefined (بدون تیک) ⟹ هیچ‌وقت پرتاب نمی‌کند، حتی روی PARTIAL', () => {
    expect(() => assertDepreciationApprovable('PARTIAL', undefined)).not.toThrow()
  })

  it('approveDepreciation=false ⟹ هیچ‌وقت پرتاب نمی‌کند، حتی روی NO_ASSET_REGISTER', () => {
    expect(() => assertDepreciationApprovable('NO_ASSET_REGISTER', false)).not.toThrow()
  })

  it('approveDepreciation=true + COVERED ⟹ عبور می‌کند', () => {
    expect(() => assertDepreciationApprovable('COVERED', true)).not.toThrow()
  })

  it('approveDepreciation=true + PARTIAL ⟹ رد می‌کند (دوره بسته نمی‌شود)', () => {
    expect(() => assertDepreciationApprovable('PARTIAL', true)).toThrow(DepreciationApprovalNotCoveredError)
  })

  it('approveDepreciation=true + NO_ASSET_REGISTER ⟹ رد می‌کند', () => {
    expect(() => assertDepreciationApprovable('NO_ASSET_REGISTER', true)).toThrow(DepreciationApprovalNotCoveredError)
  })

  it('خطای پرتاب‌شده پوشش رد‌شده را حمل می‌کند — پیام ۴۲۲ روت می‌تواند از آن استفاده کند', () => {
    try {
      assertDepreciationApprovable('PARTIAL', true)
      throw new Error('باید پرتاب می‌شد')
    } catch (err) {
      expect(err).toBeInstanceOf(DepreciationApprovalNotCoveredError)
      expect((err as DepreciationApprovalNotCoveredError).coverage).toBe('PARTIAL')
    }
  })
})
