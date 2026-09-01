// Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/category-list/page.tsx
'use client'

import { useState } from 'react'
import { Button, Container, KeenIcon } from '@atlas/ui'
import { CategoryFormSheet } from './components/category-form-sheet'
import { CategoryList } from './components/category-list'
import { useCategoryList } from './hooks/use-categories'

export default function CategoriesPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const { data } = useCategoryList()
  const allCategories = data?.data?.items ?? []

  return (
    <Container width="fluid" className="space-y-5 lg:space-y-9">
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          <h3 className="text-xl font-semibold text-foreground">دسته‌بندی‌ها</h3>
          <span className="text-sm text-muted-foreground">ثبت و مدیریت دسته‌بندی محصولات به‌صورت درختی</span>
        </div>
        <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
          <KeenIcon icon="plus" className="size-4" />
          دسته‌بندی جدید
        </Button>
      </div>

      <CategoryList />

      <CategoryFormSheet
        mode="new"
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        allCategories={allCategories}
      />
    </Container>
  )
}
