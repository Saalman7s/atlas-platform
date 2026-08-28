'use client'

import { useEffect, useRef } from 'react'
import JsBarcode from 'jsbarcode'

// فاز ۴ بند ۳: بارکد محلی (LOCAL) دیگر Code128 نیست — EAN-13 واقعی است (پیشوند ۲، فقط عددی)
// تا هر بارکدخوانی بدون تنظیم خاص آن را بومی بخواند. UNIT/PACK همچنان Code128 می‌مانند
// (رمزگذاری الفبا-عددی عمومی، سازگار با بارکدهای واقعی فروشنده).
export function BarcodeSvg({
  value,
  height = 50,
  format = 'CODE128',
}: {
  value: string
  height?: number
  format?: 'CODE128' | 'EAN13'
}) {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!ref.current) return
    try {
      JsBarcode(ref.current, value, {
        format,
        displayValue: true,
        height,
        fontSize: 14,
        margin: 4,
      })
    } catch {
      // مقدار نامعتبر — عملاً رخ نمی‌دهد چون بارکدها همیشه از سرور و از تابع تولیدکنندهٔ خودشان می‌آیند
    }
  }, [value, height, format])

  return <svg ref={ref} />
}
