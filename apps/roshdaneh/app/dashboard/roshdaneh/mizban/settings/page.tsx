'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Settings, ChevronLeft, ToggleLeft, ToggleRight, Save } from 'lucide-react'

interface Setting {
  key: string
  label: string
  desc: string
  enabled: boolean
}

const initialSettings: Setting[] = [
  { key: 'deposits', label: 'امانات', desc: 'فعال‌سازی بخش امانات', enabled: true },
  { key: 'gate', label: 'تردد', desc: 'فعال‌سازی بخش تردد', enabled: true },
  { key: 'cameraScan', label: 'اسکن دوربین', desc: 'فعال‌سازی اسکن با دوربین در تردد', enabled: false },
  { key: 'survey', label: 'نظرسنجی', desc: 'فعال‌سازی بخش نظرسنجی', enabled: true },
  { key: 'vehicles', label: 'وسایل نقلیه', desc: 'فعال‌سازی جستجوی خودرو', enabled: true },
  { key: 'notifications', label: 'اعلان‌ها', desc: 'ارسال اعلان به کاربران', enabled: true },
]

export default function SettingsPage() {
  const [settings, setSettings] = useState(initialSettings)
  const [saved, setSaved] = useState(false)

  const toggle = (key: string) => {
    setSettings((s) => s.map((x) => (x.key === key ? { ...x, enabled: !x.enabled } : x)))
    setSaved(false)
  }

  const save = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">تنظیمات</h1>
      </div>

      <div className="space-y-2">
        {settings.map((s) => (
          <Card key={s.key}>
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex-1">
                <p className="font-bold text-sm">{s.label}</p>
                <p className="text-xs text-muted-foreground">{s.desc}</p>
              </div>
              <button onClick={() => toggle(s.key)}>
                {s.enabled ? (
                  <ToggleRight className="h-7 w-7 text-emerald-500" />
                ) : (
                  <ToggleLeft className="h-7 w-7 text-muted-foreground" />
                )}
              </button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="p-4 space-y-2">
          <h3 className="font-bold">اطلاعات سامانه</h3>
          <div className="space-y-1 text-sm text-muted-foreground">
            <p>نسخه: ۱.۰.۰</p>
            <p>آخرین به‌روزرسانی: امروز</p>
          </div>
        </CardContent>
      </Card>

      <Button className="w-full" onClick={save}>
        <Save className="h-4 w-4 ml-1" /> ذخیرهٔ تنظیمات
      </Button>

      {saved && (
        <div className="text-center text-sm text-emerald-500">تنظیمات ذخیره شد.</div>
      )}
    </div>
  )
}
