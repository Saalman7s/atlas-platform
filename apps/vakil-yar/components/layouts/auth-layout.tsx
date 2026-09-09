// Source: apps/vakil-yar/app/login/layout.tsx — استخراج‌شده تا app/login و
// app/reset-password (هر دو خارج از یک route group) یک layout مشترک داشته باشند.
'use client'

import { ReactNode } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { branding } from '@/config/branding'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex grow flex-col">
      <div className="grid lg:grid-cols-2 grow">
        <div className="flex justify-center items-center p-8 lg:p-10 order-2 lg:order-1">
          <Card className="w-full max-w-[420px]">
            <CardContent className="p-8">
              <div className="mb-6 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary mb-3">
                  <span className="text-primary-foreground font-bold text-xl">{branding.shortName.charAt(0)}</span>
                </div>
                <h1 className="text-xl font-bold text-foreground">{branding.name}</h1>
              </div>
              {children}
            </CardContent>
          </Card>
        </div>
        <div className="lg:rounded-xl lg:border lg:border-border lg:m-5 order-1 lg:order-2 bg-gradient-to-br from-primary/90 to-primary/60">
          <div className="flex flex-col p-8 lg:p-16 gap-4">
            <div className="flex flex-col gap-3 mt-8">
              <h3 className="text-2xl font-semibold text-primary-foreground">مدیریت دفتر وکالت</h3>
              <p className="text-base font-medium text-primary-foreground/80">
                پرونده، جلسات دادگاه، موکلین و رزومه‌ی عمومی — همه در یک سامانه
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
