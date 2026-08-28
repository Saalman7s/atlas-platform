// Source: apps/etebar/app/dashboard/credits/page.tsx (Container + Toolbar)
//       + vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/product-list/page.tsx (دکمهٔ افزودن + Sheet)
'use client'

import { useState } from 'react'
import { Button } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { ProductFormSheet } from './components/product-form-sheet'
import { ProductList } from './components/product-list'

export default function ProductsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>محصولات</ToolbarTitle>
            <p className="text-sm text-muted-foreground">ثبت و مدیریت محصولات و بارکد(های) هر کدام</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)}>
              <KeenIcon icon="plus" className="me-2 size-4" />
              محصول جدید
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <ProductList />
      </Container>

      <ProductFormSheet mode="new" open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </>
  )
}
