'use client'

import { useSession } from 'next-auth/react'
import Link from 'next/link'
import {
  Users,
  TrendingUp,
  Flag,
  HelpCircle,
  Calendar,
  Radio,
  ClipboardList,
  BookOpen,
  Shield,
  ChevronLeft,
  Home,
  DoorOpen,
} from 'lucide-react'
import { Card, CardContent } from '@atlas/ui'
import { Button } from '@atlas/ui'

const features = [
  {
    title: 'باشگاه‌ها',
    description: 'فضای اختصاصی مجموعه‌ها، کلاس‌ها و اعضا',
    icon: Users,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10',
    href: '/dashboard/roshdaneh/clubs',
    badge: '۴ باشگاه',
  },
  {
    title: 'مسیر رشد و کارنامه',
    description: 'نمودار رشد، کارنامه و همهٔ فعالیت‌های ثبت‌شده',
    icon: TrendingUp,
    color: 'text-cyan-500',
    bgColor: 'bg-cyan-500/10',
    href: '/dashboard/growth',
    badge: '۱۲ فعالیت',
  },
  {
    title: 'چالش‌ها',
    description: 'چالش‌های کتاب‌خوانی و تربیتی با امتیاز و نشان',
    icon: Flag,
    color: 'text-orange-500',
    bgColor: 'bg-orange-500/10',
    href: '/dashboard/challenges',
    badge: '۳ تکمیل',
  },
  {
    title: 'آزمون و مسابقات',
    description: 'آزمون آنلاین، تصحیح خودکار و رتبه‌بندی',
    icon: HelpCircle,
    color: 'text-amber-500',
    bgColor: 'bg-amber-500/10',
    href: '/dashboard/roshdaneh/exams',
    badge: '۱ آزمون فعال',
  },
  {
    title: 'پلنر و حضور',
    description: 'برنامهٔ شخصی، عادت‌ها و حضور و غیاب',
    icon: Calendar,
    color: 'text-rose-500',
    bgColor: 'bg-rose-500/10',
    href: '/dashboard/roshdaneh/planner',
    badge: '۵/۸ انجام شد',
  },
  {
    title: 'پخش زنده',
    description: 'کلاس‌ها و نشست‌های زنده و آرشیو',
    icon: Radio,
    color: 'text-cyan-500',
    bgColor: 'bg-cyan-500/10',
    href: '/dashboard/roshdaneh/live',
    badge: '۲ جلسه',
  },
  {
    title: 'ثبت‌نام دوره‌ها',
    description: 'دوره، اردو، کارگاه و مسابقه',
    icon: ClipboardList,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-500/10',
    href: '/dashboard/roshdaneh/programs',
    badge: '۱ ثبت‌نام',
  },
  {
    title: 'میزبان',
    description: 'سامانهٔ مدیریت اسکان و میزبانی',
    icon: Home,
    color: 'text-blue-500',
    bgColor: 'bg-blue-500/10',
    href: '/dashboard/roshdaneh/mizban',
    badge: '۳ رویداد',
  },
]

export default function RoshdanehPage() {
  const { data: session } = useSession()
  const user = session?.user

  return (
    <div className="space-y-6 p-4 md:p-6" dir="rtl">
      {/* Header Card */}
      <Card className="overflow-hidden border-0 bg-gradient-to-br from-emerald-500/10 to-cyan-500/10">
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 shadow-lg shadow-emerald-500/30">
              <span className="text-2xl text-white">✨</span>
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-black">رشدانه+ • زیست‌بوم تربیتی</h1>
              <p className="text-sm text-muted-foreground">
                {user?.name || 'عضو'} • سطح ۱ • ۰ امتیاز رشدانه
              </p>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <div className="flex-1 rounded-xl bg-emerald-500/10 p-3 text-center">
              <div className="text-2xl font-black text-emerald-500">۰</div>
              <div className="text-xs text-muted-foreground">نشان</div>
            </div>
            <div className="flex-1 rounded-xl bg-amber-500/10 p-3 text-center">
              <div className="text-2xl font-black text-amber-500">۰</div>
              <div className="text-xs text-muted-foreground">امتیاز</div>
            </div>
            <div className="flex-1 rounded-xl bg-cyan-500/10 p-3 text-center">
              <div className="text-2xl font-black text-cyan-500">۰</div>
              <div className="text-xs text-muted-foreground">باشگاه</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Section Title */}
      <h2 className="text-lg font-bold px-1">بخش‌های رشدانه+</h2>

      {/* Feature Cards */}
      <div className="space-y-3">
        {features.map((feature) => (
          <Link key={feature.title} href={feature.href}>
            <Card className="transition-all hover:shadow-md hover:border-primary/30">
              <CardContent className="flex items-center gap-4 p-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${feature.bgColor} border border-current/20`}>
                  <feature.icon className={`h-6 w-6 ${feature.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground truncate">
                    {feature.description}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-xs font-bold ${feature.color}`}>
                    {feature.badge}
                  </span>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Daily Activity Recording */}
      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10">
            <BookOpen className="h-6 w-6 text-cyan-500" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold">ثبت فعالیت روزانه</h3>
            <p className="text-sm text-muted-foreground">
              کتاب‌خوانی، تربیتی، عبادی، ورزشی و مهارتی
            </p>
          </div>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/dashboard/roshdaneh/record-activity">ثبت</Link>
          </Button>
        </CardContent>
      </Card>

      {/* Admin Panel */}
      <Card>
        <CardContent className="flex items-center gap-4 p-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10">
            <Shield className="h-6 w-6 text-amber-500" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold">پنل مدیریت مجموعه</h3>
            <p className="text-sm text-muted-foreground">
              اعضا، اطلاعیه‌ها و گزارش عملکرد باشگاه
            </p>
          </div>
          <Button variant="secondary" size="sm" asChild>
            <Link href="/dashboard/roshdaneh/admin">ورود</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
