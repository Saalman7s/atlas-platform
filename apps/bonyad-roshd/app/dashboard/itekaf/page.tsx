import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export default async function ItekafPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) redirect('/login')
  const application = await db.registrationApplication.findUnique({ where: { userId: session.user.id }, select: { status: true, wantsItekaf: true } })
  if (application?.status !== 'APPROVED' || !application.wantsItekaf) redirect('/dashboard/registration')
  return <div className="mx-auto max-w-3xl p-4 sm:p-6"><Card><CardHeader><CardTitle>اعتکاف</CardTitle></CardHeader><CardContent className="text-sm leading-7 text-muted-foreground">درخواست شما برای پیگیری اعتکاف تأیید شده است. اطلاعات دوره و فرم ثبت‌نام هر برنامه پس از اعلام زمان‌بندی در همین بخش قرار می‌گیرد.</CardContent></Card></div>
}
