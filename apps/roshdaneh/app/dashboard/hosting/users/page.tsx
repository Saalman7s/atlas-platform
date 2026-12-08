// Source: apps/mizban/app/dashboard/events/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { requireRole } from '@/bonyad/lib/hosting/current-user'
import { Role } from '@/bonyad/lib/hosting/db'
import { NewUserButton } from './_components/new-user-button'
import { UsersTable } from './_components/users-table'

export const metadata = { title: 'کاربران' }

export default async function UsersPage() {
  await requireRole([Role.ADMIN])

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>کاربران مجموعه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت کاربران و نقش‌های دسترسی</p>
          </ToolbarHeading>
          <ToolbarActions>
            <NewUserButton />
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <UsersTable />
        </Suspense>
      </Container>
    </>
  )
}
