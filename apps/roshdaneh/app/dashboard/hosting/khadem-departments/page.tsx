// Source: apps/mizban/app/dashboard/settings/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { requireRole } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'
import { KhademDepartmentsManager } from './_components/khadem-departments-manager'

export const metadata = { title: 'بخش‌های خادمان' }

export default async function KhademDepartmentsPage() {
  await requireRole([Role.ADMIN])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>بخش‌های خادمان</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              بخش‌ها بین دوره‌ها باقی می‌مانند و هرگز حذف نمی‌شوند؛ فقط می‌توانید غیرفعالشان کنید
            </p>
          </ToolbarHeading>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <KhademDepartmentsManager />
        </Suspense>
      </Container>
    </>
  )
}
