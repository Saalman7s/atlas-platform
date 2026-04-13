// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx
'use client'

import Link from 'next/link'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { IntroductionRequestForm } from '../_components/introduction-request-form'

export default function NewIntroductionRequestPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>درخواست معرفی‌نامه جدید</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              مرحله ۴: درخواست خرید از فروشگاه مشخص پس از تأیید اعتبار
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/introduction-requests">
              <Button variant="outline" size="sm">
                <KeenIcon icon="arrow-right" className="me-1.5" />
                بازگشت
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <IntroductionRequestForm />
      </Container>
    </>
  )
}
