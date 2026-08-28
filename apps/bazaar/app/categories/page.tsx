// Source: apps/bazaar/app/products/page.tsx (همان ساختار Container + Toolbar)
'use client'

import { useState } from 'react'
import { Button } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { CategoryFormSheet } from './components/category-form-sheet'
import { CategoryList } from './components/category-list'
import { useCategoryList } from './hooks/use-categories'

export default function CategoriesPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const { data } = useCategoryList()
  const allCategories = data?.data?.items ?? []

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>دسته‌بندی‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">ثبت و مدیریت دسته‌بندی محصولات به‌صورت درختی</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)}>
              <KeenIcon icon="plus" className="me-2 size-4" />
              دسته‌بندی جدید
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <CategoryList />
      </Container>

      <CategoryFormSheet
        mode="new"
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        allCategories={allCategories}
      />
    </>
  )
}
