// Source: apps/bazaar/app/categories/page.tsx (همان الگو)
'use client'

import { useState } from 'react'
import { Button } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { BrandFormSheet } from './components/brand-form-sheet'
import { BrandList } from './components/brand-list'

export default function BrandsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>برندها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">ثبت و مدیریت برندهای محصولات</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)}>
              <KeenIcon icon="plus" className="me-2 size-4" />
              برند جدید
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <BrandList />
      </Container>

      <BrandFormSheet mode="new" open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </>
  )
}
