'use client'

import { Button } from '@/components/ui/button'

export function ExportButton() {
  const handleExport = () => {
    const month = new Date().toISOString().slice(0, 7)
    window.open(`/api/installments/export?month=${month}`, '_blank')
  }

  return (
    <Button variant="outline" onClick={handleExport}>
      <span className="me-2">📊</span>خروجی اکسل ماه جاری
    </Button>
  )
}
