// Source: apps/mizban/app/dashboard/users/page.tsx (الگو)
// این صفحه فقط برای OWNER/ADMIN محیط کاری قابل دسترسی است؛ بقیه پیام ۴۰۳ می‌بینند.
import { Suspense } from 'react'
import { Skeleton } from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { currentUser } from '@/lib/current-user'
import { NewUserButton } from './_components/new-user-button'
import { UsersTable } from './_components/users-table'

export const metadata = { title: 'کاربران' }

export default async function UsersPage() {
  const user = await currentUser()

  const canManage =
    user?.role === 'OWNER' || user?.role === 'ADMIN'

  if (!canManage) {
    return (
      <Container>
        <div className="flex items-center justify-center min-h-[40vh]">
          <p className="text-muted-foreground text-center">
            فقط مالک یا ادمین محیط کاری به این بخش دسترسی دارند.
          </p>
        </div>
      </Container>
    )
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>کاربران</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت اعضا و نقش‌های محیط کاری</p>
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
