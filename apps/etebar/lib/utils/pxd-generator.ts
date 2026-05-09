import { db } from '@/lib/db'
import { getJalaliYear } from '@atlas/persian-date'

/**
 * دسته‌بندی کدهای PXD
 */
export const PXD_CATEGORIES = {
  INTRODUCTION: '01',      // معرفی‌نامه
  PURCHASE_REQUEST: '02',  // درخواست خرید
  EXPENSE: '03',           // هزینه
  INSTALLMENT: '04',       // قسط
  PROMOTION: '05',         // ترفیع
  CONTRACT: '06',          // قرارداد
} as const

/**
 * تولید کد PXD یونیک برای اسناد مالی
 * فرمت: YYYY-CC-NNNNNN
 * - YYYY: سال شمسی (مثلاً 1405)
 * - CC: کد دسته‌بندی (01-99)
 * - NNNNNN: شماره سریال 6 رقمی (000001-999999)
 * 
 * مثال: 1405-04-000123 (قسط شماره 123 در سال 1405)
 * 
 * @param category کد دسته‌بندی (از PXD_CATEGORIES)
 * @returns کد PXD یونیک
 */
export async function generatePxdCode(category: string): Promise<string> {
  // دریافت سال شمسی جاری
  const year = getJalaliYear()
  
  // ساخت پیشوند
  const prefix = `${year}-${category}-`
  
  // پیدا کردن آخرین شماره در این دسته و سال
  const lastRecord = await db.installment.findFirst({
    where: {
      pxdCode: { startsWith: prefix }
    },
    orderBy: { pxdCode: 'desc' }
  })
  
  let sequence = 1
  if (lastRecord?.pxdCode) {
    // استخراج شماره سریال از کد
    const parts = lastRecord.pxdCode.split('-')
    if (parts.length === 3) {
      const lastSeq = parseInt(parts[2] || '0')
      if (!isNaN(lastSeq)) {
        sequence = lastSeq + 1
      }
    }
  }
  
  // بررسی سقف (999999)
  if (sequence > 999999) {
    throw new Error('تعداد اسناد در این دسته به حداکثر رسیده است')
  }
  
  // ساخت کد نهایی
  return `${prefix}${sequence.toString().padStart(6, '0')}`
}

/**
 * اعتبارسنجی کد PXD
 * @param code کد PXD
 * @returns true اگر کد معتبر باشد
 */
export function validatePxdCode(code: string): boolean {
  const pattern = /^\d{4}-\d{2}-\d{6}$/
  return pattern.test(code)
}

/**
 * تجزیه کد PXD
 * @param code کد PXD
 * @returns اجزای کد (سال، دسته، شماره)
 */
export function parsePxdCode(code: string): { year: number; category: string; sequence: number } | null {
  if (!validatePxdCode(code)) return null
  
  const parts = code.split('-')
  return {
    year: parseInt(parts[0]),
    category: parts[1],
    sequence: parseInt(parts[2])
  }
}
