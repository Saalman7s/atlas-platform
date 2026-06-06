import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/current-user'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { UsersTable } from './_components/users-table'

export const metadata = { title: 'کاربران سامانه | اعتبار' }

export default async function UsersPage() {
  const user = await currentUser()
  if (!user || user.role !== 'SUPER_ADMIN') redirect('/dashboard')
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
