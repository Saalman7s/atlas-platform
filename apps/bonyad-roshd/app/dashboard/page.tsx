import { branding } from '@/config/branding'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const application = session?.user?.id ? await db.registrationApplication.findUnique({ where: { userId: session.user.id }, select: { status: true, wantsItekaf: true } }) : null
  return (
    <div className="container mx-auto p-6">
      <Card>
        <CardHeader>
          <CardTitle>{branding.name}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            برای عضویت در مجموعه و فعال‌شدن امکانات ویژه یا ثبت‌نام اعتکاف، درخواست تکمیلی خود را ثبت و پیگیری کنید.
          </p>
          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <Link className="rounded-md bg-primary px-4 py-2 text-primary-foreground" href="/dashboard/registration">{application ? 'پیگیری ثبت‌نام تکمیلی' : 'تکمیل ثبت‌نام'}</Link>
            {session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN' ? <Link className="rounded-md border px-4 py-2" href="/dashboard/members">مدیریت اعضای سازمان</Link> : null}
            {application?.status === 'APPROVED' && application.wantsItekaf && <Link className="rounded-md border px-4 py-2" href="/dashboard/itekaf">بخش اعتکاف</Link>}
            {session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN' ? <Link className="rounded-md border px-4 py-2" href="/dashboard/registration/review">بررسی درخواست‌ها</Link> : null}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
