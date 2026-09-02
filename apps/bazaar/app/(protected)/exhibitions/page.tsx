// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/category-list/page.tsx
//         (هدر container-fluid + دکمهٔ ایجاد + فهرست + Sheet)
//
// ۱۴۰۵/۰۶/۱۲ (به درخواست سعید): تا امروز نمایشگاه فقط از داخل صفحهٔ فروش ساخته می‌شد و
// اپراتور سر هر فاکتور آن را انتخاب می‌کرد. حالا انتخابِ «دورهٔ جاری» در تنظیمات فروشگاه
// است و صفحهٔ فروش دیگر انتخابگر ندارد — پس مدیریت خودِ نمایشگاه‌ها به این صفحه آمد،
// کنار «شرکای پشتیبان».
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { ExhibitionFormSheet } from './components/exhibition-form-sheet'
import { ExhibitionList } from './components/exhibition-list'

export default function ExhibitionsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">نمایشگاه‌ها</h1>
          <span className="text-sm text-muted-foreground">
            دوره‌های فروش نمایشگاهی — انتخاب «دورهٔ جاری» در تنظیمات فروشگاه انجام می‌شود
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" asChild>
            <Link href="/settings">
              <KeenIcon icon="setting-2" className="size-4" />
              انتخاب دورهٔ جاری
            </Link>
          </Button>
          <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
            <KeenIcon icon="plus" className="size-4" />
            نمایشگاه جدید
          </Button>
        </div>
      </div>

      <ExhibitionList />

      <ExhibitionFormSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} exhibition={null} />
    </Container>
  )
}
