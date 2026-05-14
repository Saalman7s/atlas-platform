'use client'

import { Button } from '@/components/ui/button'

export function ExportButton() {
  const handleExport = () => {
    const now = new Date()
    const jalaliMonth = `${now.getFullYear() - 621}-${String(now.getMonth() + 1).padStart(2, '0')}`
    window.open(`/api/installments/export?month=${jalaliMonth}`, '_blank')
  }

  return (
    <Button variant="outline" onClick={handleExport}>
      <span className="me-2">📊</span>خروجی اکسل ماه جاری
    </Button>
  )
}
