// Source: apps/mizban/app/login/layout.tsx — نام برند هاردکد نیست (ت۱)، از config/branding.ts می‌آید.
'use client'

import { ReactNode } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { branding } from '@/config/branding'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex grow flex-col">
      <div className="grid lg:grid-cols-2 grow">
        <div className="flex justify-center items-center p-8 lg:p-10 order-2 lg:order-1">
          <Card className="w-full max-w-[420px]">
            <CardContent className="p-8">
              <div className="mb-6 text-center">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 mb-3 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={branding.logo} alt={branding.name} width={48} height={48} className="object-contain" />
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
              <h3 className="text-2xl font-semibold text-primary-foreground">{branding.name}</h3>
              <p className="text-base font-medium text-primary-foreground/80">{branding.tagline}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
