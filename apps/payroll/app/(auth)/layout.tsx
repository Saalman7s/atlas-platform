import { ReactNode } from 'react'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex grow flex-col">
      <div className="grid lg:grid-cols-2 grow">
        <div className="flex justify-center items-center p-8 lg:p-10 order-2 lg:order-1">
          <div className="w-full max-w-[420px]">
            <div className="mb-6 text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary mb-3">
                <span className="text-primary-foreground font-bold text-xl">ف</span>
              </div>
              <h1 className="text-xl font-bold text-foreground">سامانه فیش حقوقی</h1>
            </div>
            {children}
          </div>
        </div>
        <div className="lg:rounded-xl lg:border lg:border-border lg:m-5 order-1 lg:order-2 bg-primary/5">
          <div className="flex flex-col p-8 lg:p-16 gap-4">
            <div className="flex flex-col gap-3 mt-8">
              <h3 className="text-2xl font-semibold text-mono">مدیریت هوشمند فیش حقوقی</h3>
              <p className="text-base font-medium text-secondary-foreground">
                سامانه‌ای امن و حرفه‌ای برای مدیریت، صدور و نمایش فیش‌های حقوقی پرسنل
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
