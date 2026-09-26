// Source: apps/bazaar/app/(protected)/brands/page.tsx (همان الگو)
'use client'

import { useState } from 'react'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { BookSetFormSheet } from './components/book-set-form-sheet'
import { BookSetList } from './components/book-set-list'

export default function BooksPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <h3 className="text-xl font-semibold text-foreground">دفاتر (رسمی/غیررسمی)</h3>
          <span className="text-sm text-muted-foreground">
            دفتر فقط رویدادهای مالی را جدا می‌کند — سرفصل حساب‌ها بین همهٔ دفاتر مشترک است
          </span>
        </div>
        <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
          <KeenIcon icon="plus" className="size-4" />
          دفتر جدید
        </Button>
      </div>

      <BookSetList onCreateClick={() => setIsCreateOpen(true)} />

      <BookSetFormSheet mode="new" open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </Container>
  )
}
