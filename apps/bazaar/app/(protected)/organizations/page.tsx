// Source: apps/bazaar/app/(protected)/users/page.tsx — محافظت سمت سرور + Container/Toolbar
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { OrganizationList } from './components/organization-list'

export const metadata = { title: 'سازمان‌ها | بازار' }

export default async function OrganizationsPage() {
  const session = await getServerSession(authOptions)
  const role = (session?.user as { role?: string } | undefined)?.role
  if (!session || role !== 'SUPER_ADMIN') redirect('/pos')

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>سازمان‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت مستأجرها و سوییچ بین آن‌ها</p>
          </ToolbarHeading>
          <ToolbarActions />
        </Toolbar>
      </Container>
      <Container>
        <OrganizationList />
      </Container>
    </>
  )
}
