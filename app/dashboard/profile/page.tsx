import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/current-user'
import { db } from '@/lib/db'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { ProfileActivity, ProfileInfo } from './_components/profile-info'
import { ChangePasswordForm } from './_components/change-password-form'

export default async function ProfilePage() {
  const user = await currentUser()
  if (!user) redirect('/login')

  const profile = await db.user.findUnique({
    where: { id: user.id },
    select: {
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
      lastLoginAt: true,
    },
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>پروفایل کاربر</ToolbarTitle>
            <p className="text-sm text-muted-foreground">مدیریت اطلاعات کاربری، امنیت حساب و آخرین فعالیت‌ها</p>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <a href="/dashboard/settings">تنظیمات</a>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 lg:gap-7.5">
          <div className="col-span-1">
            <div className="grid gap-5 lg:gap-7.5">
              {profile ? (
                <>
                  <ProfileInfo
                    profile={{
                      ...profile,
                      createdAt: profile.createdAt.toISOString(),
                      lastLoginAt: profile.lastLoginAt?.toISOString() ?? null,
                    }}
                  />
                  <ProfileActivity
                    recentLogins={
                      profile.lastLoginAt
                        ? [{ date: profile.lastLoginAt.toISOString() }]
                        : []
                    }
                  />
                </>
              ) : null}
            </div>
          </div>
          <div className="col-span-1">
            <div className="grid gap-5 lg:gap-7.5">
              <ChangePasswordForm />
            </div>
          </div>
        </div>
      </Container>
    </>
  )
}
