// Source: apps/etebar/app/dashboard/suppliers/page.tsx:11-48
import { Suspense } from 'react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { Button, KeenIcon, Skeleton, Container, Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { UsersTable } from './_components/users-table'
import type { Role } from '@prisma/barname-client'

export default async function AdminUsersPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if ((session.user.role as Role) !== 'SYSTEM_ADMIN') redirect('/dashboard')

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>مدیریت کاربران</ToolbarTitle>
            <p className="text-sm text-muted-foreground">کاربران سامانه و نقش‌های دسترسی</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/admin/users/new">
              <Button variant="primary" size="sm">
                <KeenIcon icon="plus" className="me-2" />
                افزودن کاربر
              </Button>
            </Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
          <UsersTable />
        </Suspense>
      </Container>
    </>
  )
}
