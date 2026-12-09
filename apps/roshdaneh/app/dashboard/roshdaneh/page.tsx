'use client'

import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Activity, CalendarDays, ClipboardCheck, CreditCard, ShieldCheck, Sparkles, Users, UserRoundCheck } from 'lucide-react'

const sections = [
  { title: 'باشگاه‌ها', description: 'باشگاه‌های مجموعه، درخواست عضویت و پنل هر باشگاه', href: '/dashboard/clubs', Icon: Users, tone: 'text-emerald-600 bg-emerald-500/10' },
  { title: 'حضور و غیاب', description: 'ثبت جلسه، وضعیت اعضا و گزارش حضور باشگاه', href: '/dashboard/roshdaneh/attendance', Icon: Activity, tone: 'text-sky-600 bg-sky-500/10' },
  { title: 'ارزیابی‌ها', description: 'پاسخ به ارزیابی‌ها و دیدن نتیجه و بازخورد', href: '/dashboard/assessments', Icon: ClipboardCheck, tone: 'text-amber-600 bg-amber-500/10' },
  { title: 'ثبت‌نام‌ها و اردوها', description: 'برنامه‌های تربیتی و پیش‌ثبت‌نام اعتکاف راه رشد', href: '/dashboard/roshdaneh/programs', Icon: CalendarDays, tone: 'text-rose-600 bg-rose-500/10' },
  { title: 'عضویت و احراز سطح دو', description: 'ثبت جایگاه، باشگاه‌های مرتبط و پیگیری تأیید مدیر', href: '/dashboard/registration', Icon: UserRoundCheck, tone: 'text-violet-600 bg-violet-500/10' },
  { title: 'پرداخت‌ها', description: 'سوابق پرداخت ثبت‌نام‌های اعتکاف و وضعیت درگاه', href: '/dashboard/payment', Icon: CreditCard, tone: 'text-teal-600 bg-teal-500/10' },
  { title: 'پنل میزبان', description: 'ثبت رویداد و مدیریت پذیرش، نیروها و عملیات', href: '/dashboard/hosting', Icon: ShieldCheck, tone: 'text-blue-600 bg-blue-500/10' },
]

export default function RoshdanehPage() {
  return <main className="mx-auto max-w-5xl space-y-6 p-4 md:p-7" dir="rtl">
    <Card className="overflow-hidden border-0 bg-gradient-to-l from-emerald-500/15 via-cyan-500/10 to-background">
      <CardContent className="flex items-center gap-4 p-6">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-lg"><Sparkles className="size-7" /></span>
        <div><h1 className="text-2xl font-black">رشدانه+</h1><p className="mt-1 text-sm leading-7 text-muted-foreground">فضای یکپارچهٔ باشگاه‌ها، ارزیابی، برنامه‌ها و مسیر رشد مجموعه.</p></div>
      </CardContent>
    </Card>
    <section aria-labelledby="growth-sections"><h2 id="growth-sections" className="mb-3 text-lg font-bold">بخش‌های رشدانه+</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {sections.map(({ title, description, href, Icon, tone }) => <Link key={href} href={href} className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Card className="h-full transition group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md"><CardContent className="flex h-full items-start gap-3 p-4"><span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className="size-5" /></span><span><span className="block font-bold">{title}</span><span className="mt-1 block text-sm leading-6 text-muted-foreground">{description}</span></span></CardContent></Card></Link>)}
    </div></section>
  </main>
}
