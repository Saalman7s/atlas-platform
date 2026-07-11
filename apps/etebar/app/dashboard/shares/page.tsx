'use client'

// Source: apps/etebar/app/dashboard/credits/page.tsx (همان الگوی Toolbar + DataGrid)
import { Suspense, useState } from 'react'
import Link from 'next/link'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { SharesTable } from './_components/shares-table'
import { AddShareholderDialog } from './_components/add-shareholder-dialog'

export default function SharesAdminPage() {
  const [showAdd, setShowAdd] = useState(false)

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>سهامداران</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت سهام تعاونی پرسنل</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/shares/bulk-import">
              <Button variant="secondary" size="sm">
                <KeenIcon icon="file-up" className="me-2 text-sm" />
                ورود دسته‌ای
              </Button>
            </Link>
            <Button variant="primary" size="sm" onClick={() => setShowAdd(true)}>
              <KeenIcon icon="plus" className="me-2 text-sm" />
              افزودن سهامدار جدید
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <Suspense
          fallback={
            <Card className="space-y-3 p-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </Card>
          }
        >
          <SharesTable />
        </Suspense>
      </Container>

      {showAdd && <AddShareholderDialog onClose={() => setShowAdd(false)} />}
    </>
  )
}
