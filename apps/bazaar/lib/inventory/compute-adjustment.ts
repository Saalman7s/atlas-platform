// فاز ۱۰ بند ۵: شمارش انبار — اختلاف بین موجودی سیستمی و موجودی واقعی‌شمرده‌شده.
// خروجی qty این تابع مستقیم به applyStockMove(type: 'ADJUSTMENT') داده می‌شود.
export interface AdjustmentDiff {
  /** مثبت = سیستم کم‌تر از واقعیت بود (ورود اصلاحی)، منفی = سیستم بیشتر بود (خروج اصلاحی) */
  qty: number
  hasDifference: boolean
}

export function computeAdjustment(systemQty: number, countedQty: number): AdjustmentDiff {
  if (!Number.isInteger(countedQty) || countedQty < 0) {
    throw new Error('computeAdjustment: موجودی شمرده‌شده باید عدد صحیح و نامنفی باشد')
  }
  const qty = countedQty - systemQty
  return { qty, hasDifference: qty !== 0 }
}
