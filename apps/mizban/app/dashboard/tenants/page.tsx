// Source: apps/mizban/app/dashboard/users/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { requireRole } from '@/lib/current-user'
import { Role } from '@/lib/db'
import { NewTenantButton } from './_components/new-tenant-button'
import { TenantsTable } from './_components/tenants-table'

export const metadata = { title: 'مستأجرها | میزبان' }

export default async function TenantsPage() {
  await requireRole([Role.SUPERADMIN])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مستأجرها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت مجموعه‌ها و کاربران هر مستأجر</p>
          </ToolbarHeading>
          <ToolbarActions>
            <NewTenantButton />
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <TenantsTable />
        </Suspense>
      </Container>
    </>
  )
}
