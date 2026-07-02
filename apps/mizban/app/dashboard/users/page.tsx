// Source: apps/mizban/app/dashboard/events/page.tsx
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar'
import { requireRole } from '@/lib/current-user'
import { Role } from '@/lib/db'
import { NewUserButton } from './_components/new-user-button'
import { UsersTable } from './_components/users-table'

export const metadata = { title: 'کاربران | میزبان' }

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
