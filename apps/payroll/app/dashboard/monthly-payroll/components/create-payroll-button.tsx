// دکمه‌ی اقدامِ صفحه — طبق الگوی مترونیک (و apps/etebar/app/dashboard/credits/page.tsx)
// دکمه‌های سطحِ صفحه در ToolbarActions می‌نشینند، نه داخل هدر جدول. چون شیت وضعیت
// باز/بسته‌ی خودش را دارد و page.tsx یک Server Component است، دکمه و شیت با هم در
// این کامپوننت کوچک بسته‌بندی شدند.
'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@atlas/ui'
import { ImportPayrollSheet } from './import-payroll-sheet'

export function CreatePayrollButton() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
        <Plus className="size-4" />
        ایجاد حقوق ماهانه
      </Button>
      <ImportPayrollSheet open={open} onOpenChange={setOpen} />
    </>
  )
}
