// Source: apps/etebar/app/dashboard/users/page.tsx
import { redirect } from 'next/navigation'
import { currentUser } from '@atlas/auth'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { UsersTable } from './_components/users-table'

export const metadata = { title: 'کاربران | کالاپیکس' }

export default async function UsersPage() {
  const user = await currentUser(authOptions)
  if (!user || user.role !== 'ADMIN') redirect('/dashboard')
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>کاربران سامانه</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت حساب‌های کاربری</p>
          </ToolbarHeading>
          <ToolbarActions />
        </Toolbar>
      </Container>
      <Container>
        <UsersTable />
      </Container>
    </>
  )
}
