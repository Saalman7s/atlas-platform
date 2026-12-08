// Source: apps/mizban/app/dashboard/users/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { requireRole } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'
import { NewTenantButton } from './_components/new-tenant-button'
import { TenantsTable } from './_components/tenants-table'

export const metadata = { title: 'مستأجرها' }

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
