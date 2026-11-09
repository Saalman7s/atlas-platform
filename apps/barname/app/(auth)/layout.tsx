// Source: apps/etebar/app/(auth)/layout.tsx
'use client'

import { ReactNode } from 'react'
import { Card, CardContent } from '@atlas/ui'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex grow flex-col">
      <div className="grid lg:grid-cols-2 grow">
        <div className="flex justify-center items-center p-8 lg:p-10 order-2 lg:order-1">
          <Card className="w-full max-w-[420px]">
            <CardContent className="p-8">
              <div className="mb-6 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary mb-3">
                  <span className="text-primary-foreground font-bold text-xl">ب</span>
                </div>
                <h1 className="text-xl font-bold text-foreground">سامانه مدیریت بارنامه</h1>
              </div>
              {children}
            </CardContent>
          </Card>
        </div>
        {/* TODO: در etebar این پنل تصویر برند دارد (کلاس auth-branded-bg →
            media/images/2600x1600). آن دارایی در public این اپ نیست و کارت ۱ عامدانه بلوک
            CSS‌اش را از globals.css برنداشت ⇒ فعلاً با توکن‌های تم رنگ می‌شود، نه رنگ هاردکد.
            وقتی تصویر برند کارفرما در public/media/images نشست، جای این gradient می‌رود. */}
        <div className="lg:rounded-xl lg:border lg:border-border lg:m-5 order-1 lg:order-2 bg-gradient-to-bl from-primary/10 via-background to-accent">
          <div className="flex flex-col p-8 lg:p-16 gap-4">
            <div className="flex flex-col gap-3 mt-8">
              <h3 className="text-2xl font-semibold text-mono">صدور، پیگیری و تحویل بار</h3>
              <p className="text-base font-medium text-secondary-foreground">
                سامانه‌ای یکپارچه برای صدور بارنامه در شهر مبدأ، پیگیری در مسیر و ثبت تحویل با امضا در شهر مقصد
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
