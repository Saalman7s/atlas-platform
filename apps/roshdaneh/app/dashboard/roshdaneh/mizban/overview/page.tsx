'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import {
  Home,
  Users,
  Calendar,
  DoorOpen,
  Package,
  BarChart3,
  TrendingUp,
  TrendingDown,
  ChevronLeft,
  CheckCircle,
  Clock,
  AlertTriangle,
} from 'lucide-react'

const stats = [
  { label: 'خادم‌های فعال', value: 24, change: '+3', up: true, icon: Users, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
  { label: 'رویدادهای فعال', value: 3, change: '0', up: true, icon: Calendar, color: 'text-purple-500', bg: 'bg-purple-500/10' },
  { label: 'مهمان‌های امروز', value: 12, change: '+5', up: true, icon: DoorOpen, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { label: 'امانات در انتظار', value: 8, change: '-2', up: false, icon: Package, color: 'text-orange-500', bg: 'bg-orange-500/10' },
]

const recentActivity = [
  { text: 'علی رضایی وارد شد', time: '۵ دقیقه پیش', icon: CheckCircle, color: 'text-emerald-500' },
  { text: 'امانات جدید ثبت شد', time: '۱۲ دقیقه پیش', icon: Package, color: 'text-amber-500' },
  { text: 'رویداد جدید ایجاد شد', time: '۱ ساعت پیش', icon: Calendar, color: 'text-purple-500' },
  { text: 'گزارش روزانه آماده شد', time: '۲ ساعت پیش', icon: BarChart3, color: 'text-blue-500' },
  { text: 'مهمان جدید ثبت‌نام کرد', time: '۳ ساعت پیش', icon: Users, color: 'text-cyan-500' },
]

const alerts = [
  { text: 'ظرفیت رویداد "اعتکاف" تکمیل شد', type: 'warning' },
  { text: '۳ امانت بیش از ۲۴ ساعت در انتظار', type: 'alert' },
]

export default function OverviewPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">داشبورد</h1>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((a, i) => (
            <div
              key={i}
              className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
                a.type === 'warning' ? 'bg-amber-500/10 text-amber-500' : 'bg-red-500/10 text-red-500'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
              {a.text}
            </div>
          ))}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {stats.map((s, i) => {
          const Icon = s.icon
          return (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.bg}`}>
                    <Icon className={`h-5 w-5 ${s.color}`} />
                  </div>
                  <div className={`flex items-center gap-1 text-xs ${s.up ? 'text-emerald-500' : 'text-red-500'}`}>
                    {s.up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {s.change}
                  </div>
                </div>
                <p className="text-2xl font-black">{s.value}</p>
                <p className="text-xs text-muted-foreground">{s.label}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-bold mb-3">دسترسی سریع</h3>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'پذیرش', icon: DoorOpen, href: '/dashboard/roshdaneh/mizban/reception', color: 'text-amber-500' },
              { label: 'امانات', icon: Package, href: '/dashboard/roshdaneh/mizban/deposits', color: 'text-orange-500' },
              { label: 'تردد', icon: CheckCircle, href: '/dashboard/roshdaneh/mizban/gate', color: 'text-teal-500' },
              { label: 'گزارش‌ها', icon: BarChart3, href: '/dashboard/roshdaneh/mizban/reports', color: 'text-rose-500' },
            ].map((a, i) => {
              const Icon = a.icon
              return (
                <Link key={i} href={a.href}>
                  <div className="flex flex-col items-center gap-1 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <Icon className={`h-6 w-6 ${a.color}`} />
                    <span className="text-xs text-center">{a.label}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-bold mb-3 flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            فعالیت‌های اخیر
          </h3>
          <div className="space-y-3">
            {recentActivity.map((a, i) => {
              const Icon = a.icon
              return (
                <div key={i} className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${a.color}`} />
                  <div className="flex-1">
                    <p className="text-sm">{a.text}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{a.time}</span>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
