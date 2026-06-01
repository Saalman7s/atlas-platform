'use client'

import { Button } from '@/components/ui/button'

export function ExportButton() {
  const handleExport = () => {
    const now = new Date()
    const jalaliStr = now.toLocaleDateString('fa-IR-u-nu-latn', { year: 'numeric', month: '2-digit' })
    const [year, month] = jalaliStr.split('/')
    const period = `${year}-${month}`
    window.open(`/api/installments/settlement?period=${period}&download=true`, '_blank')
  }

  return (
    <Button variant="outline" onClick={handleExport}>
      <span className="me-2">📊</span>خروجی اکسل ماه جاری
    </Button>
  )
}
