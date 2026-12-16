'use client'

import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Info, ChevronLeft, Heart, BookOpen, Users, Mail } from 'lucide-react'
import { PageHeader } from '@/components/common/page-header'
import { SectionCard } from '@/components/common/section-card'

export default function AboutPage() {
  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <PageHeader title="دربارهٔ ما" backHref="/dashboard" />

      <SectionCard>
        <CardContent className="p-6 space-y-4 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 mx-auto">
            <BookOpen className="h-10 w-10 text-white" />
          </div>
          <h2 className="text-2xl font-black">رشدانه</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            رشدانه پلتفرمی برای رشد فردی، مطالعه، و ارتباط با جامعهٔ خوانندگان و علاقه‌مندان به یادگیری است.
          </p>
        </CardContent>
      </SectionCard>

      <SectionCard title="ویژگی‌ها">
        <CardContent className="p-4 space-y-3">
          {[
            { icon: BookOpen, text: 'کتابخانهٔ شخصی و قفسه‌بندی' },
            { icon: Users, text: 'باشگاه‌های مطالعاتی و گفتگو' },
            { icon: Heart, text: 'پیگیری رشد و اهداف شخصی' },
            { icon: Info, text: 'پنل مدیریت برای مؤسسات' },
          ].map((f, i) => {
            const Icon = f.icon
            return (
              <div key={i} className="flex items-center gap-3 py-2">
                <Icon className="h-5 w-5 text-primary" />
                <span className="text-sm">{f.text}</span>
              </div>
            )
          })}
        </CardContent>
      </SectionCard>

      <SectionCard>
        <CardContent className="p-4 space-y-2 text-center">
          <p className="text-xs text-muted-foreground">نسخهٔ ۱.۰.۰</p>
          <p className="text-xs text-muted-foreground">ساخته‌شده با ❤️</p>
          <div className="flex items-center justify-center gap-2 mt-2">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">info@roshdaneh.ir</span>
          </div>
        </CardContent>
      </SectionCard>
    </div>
  )
}