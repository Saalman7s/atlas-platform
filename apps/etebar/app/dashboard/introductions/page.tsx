// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/
import { Suspense } from 'react'
import Link from 'next/link'
import { IntroductionsStats } from './_components/introductions-stats'
import { IntroductionsTable } from './_components/introductions-table'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'

export const metadata = { title: 'مدیریت معرفی‌نامه‌ها | سامانه مدیریت اعتبارات' }

export default function IntroductionsPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت معرفی‌نامه‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">لیست معرفی‌نامه‌های اعتبار</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/introductions/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2" />
                معرفی‌نامه جدید
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="space-y-5">
          <Suspense fallback={<div className="grid grid-cols-2 lg:grid-cols-4 gap-5">{Array.from({length:4}).map((_,i)=><div key={i} className="h-28 animate-pulse bg-muted/30 rounded-xl"/>)}</div>}>
            <IntroductionsStats />
          </Suspense>
          <Suspense fallback={<div className="space-y-3">{Array.from({length:6}).map((_,i)=><Skeleton key={i} className="h-12 w-full"/>)}</div>}>
            <IntroductionsTable />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
