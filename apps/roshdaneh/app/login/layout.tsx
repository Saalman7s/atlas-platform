// Source: apps/etebar/app/(auth)/layout.tsx
// پس‌زمینه‌ی تصویری etebar (auth-branded-bg) حذف نشد بلکه با گرادیان جایگزین شد —
// نام و لوگو از config/branding.ts یک منبع واحد دارند.
'use client'

import { ReactNode } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { branding } from '@/config/branding'
import { Activity, BookOpen, Sparkles, Users } from 'lucide-react'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen grow flex-col bg-muted/30">
      <div className="mx-auto grid w-full max-w-[1440px] grow lg:grid-cols-2 lg:p-5">
        <div className="order-1 flex items-center justify-center p-4 sm:p-8 lg:p-10">
          <Card className="w-full max-w-[420px]">
            <CardContent className="p-6 sm:p-8">
              <div className="mb-6 text-center">
                <div className="mb-3 inline-flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
                  <Sparkles className="size-7" aria-hidden="true" />
                </div>
                <h1 className="text-xl font-black text-foreground">{branding.name}</h1>
                <p className="mt-1 text-sm text-muted-foreground">ورود به زیست‌بوم رشد، یادگیری و همراهی</p>
              </div>
              {children}
            </CardContent>
          </Card>
        </div>
        <div className="relative order-2 m-3 overflow-hidden rounded-3xl bg-gradient-to-bl from-primary via-primary/90 to-cyan-700 text-primary-foreground shadow-xl sm:m-5 lg:m-0 lg:order-2">
          <div aria-hidden="true" className="absolute -left-20 -top-20 size-72 rounded-full border border-white/15" />
          <div aria-hidden="true" className="absolute -bottom-28 -right-10 size-80 rounded-full border border-white/15" />
          <div className="relative flex min-h-44 flex-col justify-between gap-6 p-6 sm:min-h-64 sm:p-10 lg:min-h-[calc(100vh-2.5rem)] lg:p-14">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20"><Sparkles className="size-6" /></span>
              <div>
                <h2 className="font-black">{branding.name}</h2>
                <p className="text-xs text-white/70">رشد با همراهی</p>
              </div>
            </div>
            <div className="max-w-lg">
              <p className="mb-3 text-xs font-bold tracking-wide text-white/70">یک خانه برای همهٔ مسیرهای رشد</p>
              <h3 className="text-2xl font-black leading-relaxed sm:text-3xl">یاد بگیر، همراه شو، اثر بگذار.</h3>
              <p className="mt-3 max-w-md text-sm leading-7 text-white/80">{branding.description}</p>
              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  { label: 'جامعهٔ پویا', Icon: Users },
                  { label: 'یادگیری', Icon: BookOpen },
                  { label: 'رشد پیوسته', Icon: Activity },
                ].map(({ label, Icon }) => (
                  <div key={label} className="rounded-2xl border border-white/15 bg-white/10 p-3 text-center backdrop-blur-sm">
                    <Icon className="mx-auto mb-2 size-5" aria-hidden="true" />
                    <span className="text-[11px] font-medium sm:text-xs">{label}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="hidden text-xs text-white/60 lg:block">همهٔ مسیرها، از باشگاه و ارزیابی تا برنامه‌های اجتماعی، کنار هم.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
