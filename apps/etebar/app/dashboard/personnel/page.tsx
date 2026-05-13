import { Suspense } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { PersonnelFilters } from './_components/personnel-filters'
import { PersonnelCards } from './_components/personnel-cards'

export const metadata = { title: 'لیست پرسنل | سامانه مدیریت اعتبارات' }

export default function PersonnelPage() {
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت پرسنل</ToolbarTitle>
            <p className="text-sm text-muted-foreground">لیست و مدیریت پرسنل سازمان</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm">
              <KeenIcon icon="file-down" className="me-2 text-sm" />
              خروجی اکسل
            </Button>
            <Link href="/dashboard/personnel/bulk-import">
              <Button variant="secondary" size="sm">
                <KeenIcon icon="file-up" className="me-2 text-sm" />
                ورود دسته‌ای
              </Button>
            </Link>
            <Link href="/dashboard/personnel/create">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2 text-sm" />
                افزودن پرسنل
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-5">
          <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
            <Suspense fallback={<Skeleton className="h-10 w-full" />}>
              <PersonnelFilters />
            </Suspense>
          </div>
          <Suspense fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-xl" />)}
            </div>
          }>
            <PersonnelCards />
          </Suspense>
        </div>
      </Container>
    </>
  )
}
