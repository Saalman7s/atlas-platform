// Source: vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/branded.tsx
import { ReactNode } from 'react'
import Link from 'next/link'

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <style>
        {`
          .branded-bg {
            background: linear-gradient(135deg, #2563eb 0%, #1e40af 50%, #1e3a8a 100%);
            position: relative;
          }
          .branded-bg::before {
            content: '';
            position: absolute;
            inset: 0;
            background: radial-gradient(circle at 30% 50%, rgba(255,255,255,0.1) 0%, transparent 50%);
          }
          .dark .branded-bg {
            background: linear-gradient(135deg, #1e3a8a 0%, #1e293b 50%, #0f172a 100%);
            opacity: 0.95;
          }
        `}
      </style>
    <div className="grid lg:grid-cols-2 grow">
      <div className="flex justify-center items-center p-8 lg:p-10 order-2 lg:order-1">
        <div className="w-full max-w-[400px]">
          {children}
        </div>
      </div>

      <div className="lg:rounded-xl lg:border lg:border-border lg:m-5 order-1 lg:order-2 bg-top xxl:bg-center xl:bg-cover bg-no-repeat branded-bg">
        <div className="flex flex-col p-8 lg:p-16 gap-4 relative z-10">
          <Link href="/">
            <img
              src="/assets/media/app/mini-logo.svg"
              className="h-[28px] max-w-none"
              alt="Logo"
            />
          </Link>

          <div className="flex flex-col gap-3">
            <h3 className="text-2xl font-semibold text-white">
              شرکت صنعت ساختمان پارس هونام
            </h3>
            <div className="text-base font-medium text-white/90">
              سامانه مدیریت فیش‌های حقوقی پرسنل
              <br />
              <span className="text-mono font-semibold">شماره ثبت: ۴۶۴۲۵</span>
              <br />
              دسترسی امن و سریع برای مدیران و پرسنل
            </div>
          </div>
        </div>
      </div>
    </div>
    </>
  )
}
