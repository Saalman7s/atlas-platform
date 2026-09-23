// Source: vendor/metronic/metronic-tailwind-react-demos/app/(auth)/layouts/branded.tsx
// لوگو پیش از این به /assets/media/app/mini-logo.svg اشاره می‌کرد که نشانِ مترونیک بود،
// نه نشان این شرکت. حالا از config/branding.ts می‌آید.
import { ReactNode } from 'react'
import Link from 'next/link'
import { branding } from '@/config/branding'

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
          <div className="w-full max-w-[400px]">{children}</div>
        </div>

        <div className="lg:rounded-xl lg:border lg:border-border lg:m-5 order-1 lg:order-2 bg-top xxl:bg-center xl:bg-cover bg-no-repeat branded-bg">
          <div className="flex flex-col p-8 lg:p-16 gap-5 relative z-10">
            <Link href="/" className="w-fit" aria-label={branding.name}>
              {/* چیپ سفید — لوگو شفاف است و روی پس‌زمینه‌ی آبی تیره خوانا نمی‌ماند */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={branding.logo}
                className="h-[64px] w-auto max-w-none rounded-lg bg-white p-2"
                alt={branding.name}
              />
            </Link>

            <div className="flex flex-col gap-3">
              <h3 className="text-2xl font-semibold text-white">
                {branding.legalName}
              </h3>
              <div className="text-base font-medium text-white/90">
                {branding.description}
                <br />
                {/* text-white نه text-mono: این پنل پس‌زمینه‌ی آبیِ ثابت دارد و از تم
                    روشن/تیره پیروی نمی‌کند، پس توکن mono این‌جا کم‌کنتراست می‌شود. */}
                <span className="text-white font-semibold">
                  شماره ثبت: {branding.registrationNumber}
                </span>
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
