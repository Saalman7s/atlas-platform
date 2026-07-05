// Source: apps/mizban/app/login/layout.tsx
import { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex grow flex-col">
      <div className="flex justify-center items-start p-4 sm:p-8 lg:p-10 grow">
        <Card className="w-full max-w-[640px] my-6">
          <CardContent className="p-6 sm:p-8">
            <div className="mb-6 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary mb-3">
                <span className="text-primary-foreground font-bold text-xl">م</span>
              </div>
              <h1 className="text-xl font-bold text-foreground">ثبت‌نام آنلاین</h1>
            </div>
            {children}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
