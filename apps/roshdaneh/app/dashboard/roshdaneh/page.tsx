'use client'

import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { governanceLinks, useGovernanceNavigation } from '@/components/roshdaneh/governance-navigation'
import {
  BookOpen, CalendarDays, ClipboardCheck, CreditCard, Flag,
  Home, Radio, Shield, ShieldCheck, Sparkles, Trophy, UserRoundCheck, Users,
} from 'lucide-react'

const sections = [
  { title: 'باشگاه‌ها', description: 'باشگاه‌های مجموعه، درخواست عضویت و پنل باشگاه', href: '/dashboard/roshdaneh/clubs', Icon: Users, tone: 'text-emerald-600 bg-emerald-500/10' },
  { title: 'ارزیابی‌ها و آزمون‌ها', description: 'پاسخ‌گویی، نتایج و پنل ساخت ارزیابی', href: '/dashboard/assessments', Icon: ClipboardCheck, tone: 'text-amber-600 bg-amber-500/10' },
  { title: 'ثبت‌نام‌ها و اردوها', description: 'برنامه‌های تربیتی و پیش‌ثبت‌نام اعتکاف راه رشد', href: '/dashboard/roshdaneh/programs', Icon: CalendarDays, tone: 'text-rose-600 bg-rose-500/10' },
  { title: 'عضویت و احراز سطح دو', description: 'ثبت جایگاه، باشگاه‌های مرتبط و پیگیری تأیید مدیر', href: '/dashboard/registration', Icon: UserRoundCheck, tone: 'text-violet-600 bg-violet-500/10' },
  { title: 'پرداخت‌ها', description: 'سوابق پرداخت ثبت‌نام‌های اعتکاف و وضعیت درگاه', href: '/dashboard/payment', Icon: CreditCard, tone: 'text-teal-600 bg-teal-500/10' },
  { title: 'پنل میزبان', description: 'ثبت دوره و مدیریت پذیرش، تردد، امانات و نیروها', href: '/dashboard/hosting/overview', Icon: Home, tone: 'text-blue-600 bg-blue-500/10' },
  { title: 'چالش‌ها و هدف‌ها', description: 'مسیرهای رشد و پیگیری هدف‌های شخصی', href: '/dashboard/goals', Icon: Flag, tone: 'text-orange-600 bg-orange-500/10' },
  { title: 'چالش‌های گروهی', description: 'چالش‌های تربیتی و کتاب‌خوانی باشگاه‌ها', href: '/dashboard/roshdaneh/challenges', Icon: Trophy, tone: 'text-yellow-700 bg-yellow-500/10' },
  { title: 'پلنر و عادت‌ها', description: 'برنامهٔ روزانه و پیگیری عادت‌های شخصی', href: '/dashboard/roshdaneh/planner', Icon: CalendarDays, tone: 'text-lime-700 bg-lime-500/10' },
  { title: 'کتابخانه', description: 'جست‌وجو و پیگیری کتاب‌های رشد', href: '/dashboard/library', Icon: BookOpen, tone: 'text-cyan-600 bg-cyan-500/10' },
  { title: 'پخش زنده و آرشیو', description: 'جلسه‌ها و محتوای زندهٔ رشدانه', href: '/dashboard/roshdaneh/live', Icon: Radio, tone: 'text-fuchsia-600 bg-fuchsia-500/10' },
  { title: 'ثبت فعالیت روزانه', description: 'ثبت فعالیت‌های تربیتی، عبادی، ورزشی و مهارتی', href: '/dashboard/roshdaneh/record-activity', Icon: Trophy, tone: 'text-pink-600 bg-pink-500/10' },
]

const management = [
  { title: 'مدیریت باشگاه‌ها و اعضا', href: '/dashboard/clubs/manage' },
  { title: 'ساخت و مدیریت ارزیابی', href: '/dashboard/assessments/manage' },
  { title: 'مدیریت اعتکاف و درخواست‌ها', href: '/dashboard/itekaf/manage' },
  { title: 'کاربران و دسترسی‌های میزبان', href: '/dashboard/hosting/users' },
  { title: 'ورود به پنل کامل میزبان', href: '/dashboard/hosting/overview' },
]

export default function RoshdanehPage() {
  const capabilities = useGovernanceNavigation()
  const access = governanceLinks.filter(({ capability }) => capabilities?.[capability])
  return <main className="mx-auto max-w-6xl space-y-7 p-4 md:p-7" dir="rtl">
    <Card className="overflow-hidden border-0 bg-gradient-to-l from-emerald-500/15 via-cyan-500/10 to-background">
      <CardContent className="flex items-center gap-4 p-6">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-lg"><Sparkles className="size-7" /></span>
        <div><h1 className="text-2xl font-black">رشدانه+</h1><p className="mt-1 text-sm leading-7 text-muted-foreground">فضای یکپارچهٔ رشد، باشگاه‌ها، ارزیابی‌ها و برنامه‌های مجموعه.</p></div>
      </CardContent>
    </Card>
    <section aria-labelledby="growth-sections"><h2 id="growth-sections" className="mb-3 text-lg font-bold">امکانات رشدانه+</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {sections.map(({ title, description, href, Icon, tone }) => <Link key={href} href={href} className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Card className="h-full transition group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md"><CardContent className="flex h-full items-start gap-3 p-4"><span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="size-5" /></span><span><span className="block font-bold">{title}</span><span className="mt-1 block text-sm leading-6 text-muted-foreground">{description}</span></span></CardContent></Card></Link>)}
    </div></section>
    {access.length > 0 && <section aria-labelledby="governance-access">
      <h2 id="governance-access" className="mb-3 text-lg font-bold">دسترسی‌های مجموعه</h2>
      <Card><CardContent className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {access.map(({ href, label, Icon }) => <Link key={href} href={href} className="flex min-h-12 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:border-primary/40 hover:bg-muted/50">
          <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />{label}
        </Link>)}
      </CardContent></Card>
    </section>}
    <section aria-labelledby="growth-management"><div className="mb-3 flex items-center gap-2"><Shield className="size-5 text-primary"/><h2 id="growth-management" className="text-lg font-bold">پنل مدیریت اپ رشدانه+</h2></div><Card><CardContent className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">{management.map((item) => <Link key={item.href} href={item.href} className="flex min-h-12 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:border-primary/40 hover:bg-muted/50"><ShieldCheck className="size-4 shrink-0 text-primary"/>{item.title}</Link>)}</CardContent></Card><Link href="/dashboard/roshdaneh/admin" className="mt-3 inline-flex min-h-10 items-center rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground">ورود به پنل مدیریت مرکزی</Link><p className="mt-2 text-xs leading-6 text-muted-foreground">هر پنل دسترسی مدیر مجموعه را جداگانه بررسی می‌کند؛ اگر نقشی ندارید، مدیر می‌تواند از پنل میزبان برایتان دسترسی تعیین کند.</p></section>
  </main>
}
