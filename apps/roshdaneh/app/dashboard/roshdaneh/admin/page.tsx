import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { getSocialAdministrator } from '@/lib/governance/social-admin'
import { GovernanceError } from '@/lib/governance/errors'
import { Activity, ArrowUpLeft, ClipboardCheck, CreditCard, Shield, Tent, Users } from 'lucide-react'

const panels = [
  { title: 'درخواست‌های عضویت و احراز سطح دو', description: 'مدارک، جایگاه و وضعیت تأیید اعضا', href: '/dashboard/registration/review', Icon: ClipboardCheck },
  { title: 'باشگاه‌ها و اختیارات مدیران', description: 'ورود به باشگاه، ویرایش اطلاعات، ثبت فعالیت و مدیریت اعضا', href: '/dashboard/clubs/manage', Icon: Users },
  { title: 'ارزیابی‌ها و بازبینی پاسخ‌ها', description: 'ساخت ارزیابی، انتشار و ثبت بازخورد', href: '/dashboard/assessments/manage', Icon: Activity },
  { title: 'مدیریت اعتکاف راه رشد', description: 'ساخت برنامه، بررسی درخواست‌ها و مشاهدهٔ پرداخت', href: '/dashboard/itekaf/manage', Icon: Tent },
  { title: 'کاربران و دسترسی‌های میزبان', description: 'تعیین نقش و سطح دسترسی کاربران مجموعه', href: '/dashboard/hosting/users', Icon: Shield },
  { title: 'گزارش پرداخت‌های اعتکاف', description: 'رسیدگی به وضعیت پرداخت از پنل برنامه', href: '/dashboard/payment', Icon: CreditCard },
]

export default async function AdminPage() {
  const actor = await getSocialAdministrator().catch((error: unknown) => {
    if (error instanceof GovernanceError) return null
    throw error
  })
  const visiblePanels = actor?.canManageActivityCatalog ? [...panels, {
    title: 'دسته‌ها و فرم‌های فعالیت', description: 'تعریف نوع فعالیت و انتشار نسخهٔ تازهٔ فرم', href: '/dashboard/roshdaneh/record-activity/manage', Icon: ClipboardCheck,
  }] : panels
  return <main className="mx-auto max-w-5xl space-y-5 p-4 md:p-7" dir="rtl">
    <header className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="rounded-xl bg-primary/10 p-3 text-primary"><Shield className="size-6"/></span><div><h1 className="text-2xl font-black">پنل مدیریت اپ رشدانه+</h1><p className="mt-1 text-sm text-muted-foreground">مدیریت اعضا، برنامه‌ها، ارزیابی و دسترسی‌های مجموعه</p></div></div><Link href="/dashboard/roshdaneh" aria-label="بازگشت به رشدانه+" className="rounded-full p-2 text-muted-foreground hover:bg-muted"><ArrowUpLeft className="size-5"/></Link></header>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visiblePanels.map(({ title, description, href, Icon }) => <Link key={href} href={href} className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Card className="h-full transition group-hover:border-primary/40 group-hover:shadow-md"><CardContent className="flex h-full items-start gap-3 p-4"><span className="rounded-xl bg-muted p-3 text-primary"><Icon className="size-5"/></span><span><span className="block font-bold">{title}</span><span className="mt-1 block text-sm leading-6 text-muted-foreground">{description}</span></span></CardContent></Card></Link>)}</div>
    <Card><CardContent className="p-4 text-sm leading-7 text-muted-foreground">داده یا شمارندهٔ نمونه در این پنل نمایش داده نمی‌شود. مجوز هر بخش در API و صفحهٔ همان بخش بررسی می‌شود؛ اگر به پنلی دسترسی ندارید، مدیر مجموعه باید عضویت و نقش مناسب را برای حسابتان فعال کند.</CardContent></Card>
  </main>
}
