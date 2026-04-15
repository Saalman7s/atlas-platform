// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx
'use client'

import Link from 'next/link'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { PurchaseRequestForm } from '../_components/purchase-request-form'

export default function NewPurchaseRequestPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>درخواست خرید اعتباری جدید</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              ثبت درخواست خرید اقساطی از فروشگاه طرف قرارداد
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/purchase-requests">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <PurchaseRequestForm />
      </Container>
    </>
  )
}
