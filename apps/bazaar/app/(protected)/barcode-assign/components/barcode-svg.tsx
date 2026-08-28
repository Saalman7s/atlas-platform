'use client'

import { useEffect, useRef } from 'react'
import JsBarcode from 'jsbarcode'

export function BarcodeSvg({ value, height = 50 }: { value: string; height?: number }) {
  const ref = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!ref.current) return
    try {
      JsBarcode(ref.current, value, {
        format: 'CODE128',
        displayValue: true,
        height,
        fontSize: 14,
        margin: 4,
      })
    } catch {
      // مقدار نامعتبر برای Code128 — عملاً رخ نمی‌دهد چون بارکدها همیشه از سرور می‌آیند
    }
  }, [value, height])

  return <svg ref={ref} />
}
