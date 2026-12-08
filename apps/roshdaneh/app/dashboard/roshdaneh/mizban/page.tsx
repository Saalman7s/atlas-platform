'use client'

import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import {
  Home,
  Users,
  Calendar,
  DoorOpen,
  FileText,
  BarChart3,
  Settings,
  UserCheck,
  ClipboardList,
  ChevronLeft,
  Package,
  Scan,
  Building2,
  Star,
  Building,
  Shield,
  Car,
} from 'lucide-react'

const features = [
  { title: 'داشبورد', desc: 'آمار و اطلاعات کلی', icon: Home, href: '/dashboard/roshdaneh/mizban/overview', color: 'text-blue-500', bg: 'bg-blue-500/10' },
  { title: 'خادم‌ها', desc: 'مدیریت خادم‌ها و حضور', icon: Users, href: '/dashboard/roshdaneh/mizban/khadems', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { title: 'رویدادها', desc: 'مدیریت رویدادها و دوره‌ها', icon: Calendar, href: '/dashboard/roshdaneh/mizban/events', color: 'text-purple-500', bg: 'bg-purple-500/10' },
  { title: 'پذیرش', desc: 'پذیرش و ثبت‌نام', icon: DoorOpen, href: '/dashboard/roshdaneh/mizban/reception', color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { title: 'مهمان‌ها', desc: 'مدیریت مهمان‌ها', icon: UserCheck, href: '/dashboard/roshdaneh/mizban/guests', color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
  { title: 'گزارش‌ها', desc: 'گزارش‌ها و آمار', icon: BarChart3, href: '/dashboard/roshdaneh/mizban/reports', color: 'text-rose-500', bg: 'bg-rose-500/10' },
  { title: 'ثبت‌نام عمومی', desc: 'فرم ثبت‌نام عمومی', icon: ClipboardList, href: '/dashboard/roshdaneh/mizban/register', color: 'text-indigo-500', bg: 'bg-indigo-500/10' },
  { title: 'تنظیمات', desc: 'تنظیمات سامانه', icon: Settings, href: '/dashboard/roshdaneh/mizban/settings', color: 'text-gray-500', bg: 'bg-gray-500/10' },
  { title: 'امانات', desc: 'ثبت قبض امانت', icon: Package, href: '/dashboard/roshdaneh/mizban/deposits', color: 'text-orange-500', bg: 'bg-orange-500/10' },
  { title: 'تردد', desc: 'ثبت ورود و خروج', icon: Scan, href: '/dashboard/roshdaneh/mizban/gate', color: 'text-teal-500', bg: 'bg-teal-500/10' },
  { title: 'بخش‌های خادمان', desc: 'مدیریت بخش‌ها', icon: Building2, href: '/dashboard/roshdaneh/mizban/khadem-departments', color: 'text-violet-500', bg: 'bg-violet-500/10' },
  { title: 'نظرسنجی', desc: 'نتایج نظرسنجی', icon: Star, href: '/dashboard/roshdaneh/mizban/survey', color: 'text-yellow-500', bg: 'bg-yellow-500/10' },
  { title: 'مستأجرها', desc: 'مدیریت مستأجرها', icon: Building, href: '/dashboard/roshdaneh/mizban/tenants', color: 'text-pink-500', bg: 'bg-pink-500/10' },
  { title: 'کاربران', desc: 'مدیریت کاربران', icon: Shield, href: '/dashboard/roshdaneh/mizban/users', color: 'text-red-500', bg: 'bg-red-500/10' },
  { title: 'وسایل نقلیه', desc: 'جستجوی خودرو', icon: Car, href: '/dashboard/roshdaneh/mizban/vehicles', color: 'text-slate-500', bg: 'bg-slate-500/10' },
]

export default function MizbanPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">میزبان</h1>
      </div>
      <Card>
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground leading-7">
            سامانهٔ مدیریت اسکان و میزبانی — مدیریت خادم‌ها، رویدادها، پذیرش و
            مهمان‌ها.
          </p>
        </CardContent>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        {features.map((f) => (
          <Link key={f.title} href={f.href}>
            <Card className="transition-all hover:shadow-md hover:border-primary/30 h-full">
              <CardContent className="flex flex-col items-center gap-2 p-4 text-center">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${f.bg}`}>
                  <f.icon className={`h-6 w-6 ${f.color}`} />
                </div>
                <h3 className="font-bold text-sm">{f.title}</h3>
                <p className="text-xs text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
