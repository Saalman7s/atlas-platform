// Source: apps/etebar/app/dashboard/users/page.tsx — محافظت سمت سرور + Container/Toolbar
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { UserList } from './components/user-list'

export const metadata = { title: 'کاربران | بازار' }

export default async function UsersPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || role !== 'SUPER_ADMIN') redirect('/pos')

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>کاربران</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت حساب‌های کاربری و سطوح دسترسی</p>
          </ToolbarHeading>
          <ToolbarActions />
        </Toolbar>
      </Container>
      <Container>
        <UserList />
      </Container>
    </>
  )
}
