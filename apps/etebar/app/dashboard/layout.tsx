import { ReactNode } from 'react'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'
import { DashboardLayout } from '@/components/layouts/dashboard-layout'
import { getSignInBlock } from '@/lib/personnel/attendance'
import { isCreditModuleEnabled } from '@/lib/credit-module'
import { isIdentityCurrent, isMobileCurrent } from '@/lib/identity/status'

// گیت احراز اجباری پس از ورود (تصمیم سعید، ETB-M16-01) — فقط complete-profile و خروج باز است؛
// بقیهٔ /dashboard تا احراز معتبر بسته است. زیرمسیرها هم مجازند (مثلاً دیالوگ تغییر موبایل همان‌جا).
const COMPLETE_PROFILE_PATH = '/dashboard/my-shares/complete-profile'

export default async function Layout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  // session سی‌روزهٔ فردی که در لیست غیبت جدید غایب شده، در اولین درخواست داشبورد بسته می‌شود؛
  // signOut سمت کلاینت در صفحهٔ لاگین انجام می‌شود (proxy.ts این مسیر را با session باز رد نمی‌کند)
  const block = await getSignInBlock({ id: session.user.id, role: session.user.actualRole ?? session.user.role })
  if (block) redirect(`/login?reason=absent${block.attendanceListDate ? `&date=${encodeURIComponent(block.attendanceListDate)}` : ''}`)

  // نقش واقعی (actualRole ?? role) — نقش موقت «پنل شخصی» مدیر را گیت نمی‌کند، نقش واقعی مدیر هم مستثناست.
  const actualRole = session.user.actualRole ?? session.user.role
  if (actualRole === 'PERSONNEL') {
    const pathname = (await headers()).get('x-pathname') ?? ''
    const onCompleteProfile = pathname === COMPLETE_PROFILE_PATH || pathname.startsWith(`${COMPLETE_PROFILE_PATH}/`)
    if (!onCompleteProfile) {
      // کوئری سبک — فقط ستون‌های لازم برای isIdentityCurrent/isMobileCurrent (lib/identity/status.ts،
      // تعریف یکپارچهٔ «احراز معتبر»). پرسنلی که مدیر دستی ساخته (یا رکورد Personnel ندارد) هم
      // چون snapshot تأییدشده‌ای ندارد، همین مسیر بسته می‌شود.
      const personnel = await db.personnel.findFirst({
        where: { userId: session.user.id, deletedAt: null },
        select: {
          nationalCode: true,
          birthDate: true,
          mobile: true,
          identityVerifiedAt: true,
          identityVerifiedNationalCode: true,
          identityVerifiedBirthDate: true,
          mobileVerifiedAt: true,
          mobileVerifiedNumber: true,
          mobileVerifiedNationalCode: true,
          identityReviewStatus: true,
        },
      })
      const verified = !!personnel && isIdentityCurrent(personnel) && isMobileCurrent(personnel)
      if (!verified) redirect(COMPLETE_PROFILE_PATH)
    }
  }

  return <DashboardLayout creditModuleEnabled={await isCreditModuleEnabled()}>{children}</DashboardLayout>
}
