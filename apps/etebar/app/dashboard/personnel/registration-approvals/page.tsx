// Source: apps/etebar/app/dashboard/introduction-requests/page.tsx — ساختار تخت (Container + Toolbar + Suspense)
import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Card } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { RegistrationApprovalsTable } from './_components/registration-approvals-table'

export const metadata = { title: 'صف تأیید ثبت‌نام | سامانه مدیریت اعتبارات' }

export default function RegistrationApprovalsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>صف تأیید ثبت‌نام</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              ثبت‌نام‌های خارج از فهرست پرسنل در انتظار بررسی
            </p>
          </ToolbarHeading>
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
          <RegistrationApprovalsTable />
        </Suspense>
      </Container>
    </>
  )
}
