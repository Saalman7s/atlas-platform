'use client'

import Link from 'next/link'
import { Button, Container, KeenIcon, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { InvoiceList } from './components/invoice-list'

export default function InvoicesPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>فاکتورها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              فاکتورها و پیش‌فاکتورهای ثبت‌شده — چاپ دوبارهٔ فیش و تأیید پیش‌فاکتور
            </p>
          </ToolbarHeading>
          <Link href="/pos">
            <Button variant="primary" size="sm">
              <KeenIcon icon="shop" className="me-1.5 size-4" />
              فروش جدید
            </Button>
          </Link>
        </Toolbar>
      </Container>

      <Container>
        <InvoiceList />
      </Container>
    </>
  )
}
