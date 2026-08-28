// Source: apps/bazaar/app/(protected)/brands/page.tsx (همان الگو)
'use client'

import { useState } from 'react'
import { Button, Container, KeenIcon, Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { SponsorFormSheet } from './components/sponsor-form-sheet'
import { SponsorList } from './components/sponsor-list'

export default function SponsorsPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>شرکای پشتیبان</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              قاعدهٔ تقسیم پرداخت هر شرکت با نمایشگاه — درصد سهم شرکت، تخفیف ما و سقف مصرفی هر نفر
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="primary" size="sm" onClick={() => setIsCreateOpen(true)}>
              <KeenIcon icon="plus" className="me-2 size-4" />
              شرکت جدید
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <SponsorList />
      </Container>

      <SponsorFormSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </>
  )
}
