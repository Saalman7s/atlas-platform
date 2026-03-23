import { ReactNode } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div
      className="min-h-screen flex flex-col"
      dir="rtl"
    >
      <style>{`
        .auth-branded-bg {
          background-image: url('/media/images/2600x1600/1.png');
        }
        .dark .auth-branded-bg {
          background-image: url('/media/images/2600x1600/1-dark.png');
        }
      `}</style>
      <div className="grid lg:grid-cols-2 grow">
        <div className="flex justify-center items-center p-8 lg:p-10 order-2 lg:order-1">
          <Card className="w-full max-w-[420px]">
            <CardContent className="p-8">
              <div className="mb-6 text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary mb-3">
                  <span className="text-primary-foreground font-bold text-xl">ا</span>
                </div>
                <h1 className="text-xl font-bold text-foreground">سامانه اعتبار</h1>
              </div>
              {children}
            </CardContent>
          </Card>
        </div>
        <div className="lg:rounded-xl lg:border lg:border-border lg:m-5 order-1 lg:order-2 bg-top xl:bg-cover bg-no-repeat auth-branded-bg">
          <div className="flex flex-col p-8 lg:p-16 gap-4">
            <div className="flex flex-col gap-3 mt-8">
              <h3 className="text-2xl font-semibold text-mono">مدیریت هوشمند اعتبارات</h3>
              <p className="text-base font-medium text-secondary-foreground">سامانه‌ای امن و حرفه‌ای برای مدیریت اعتبار، اقساط و تسویه کارمندان سازمان</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
