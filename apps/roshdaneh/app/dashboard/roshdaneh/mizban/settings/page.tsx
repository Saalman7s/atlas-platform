'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Settings, Save, ChevronLeft } from 'lucide-react'

export default function SettingsPage() {
  const [tenantName, setTenantName] = useState('مؤسسه تربیتی حرکت')
  const [enableDeposits, setEnableDeposits] = useState(true)
  const [message, setMessage] = useState('')

  const save = () => {
    setMessage('تنظیمات ذخیره شد.')
    setTimeout(() => setMessage(''), 3000)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/mizban" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">تنظیمات</h1>
      </div>

      {message && (
        <Card>
          <CardContent className="p-3 text-center text-sm text-emerald-500">{message}</CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4 space-y-3">
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">نام مؤسسه</label>
            <input
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              value={tenantName}
              onChange={(e) => setTenantName(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">فعال‌سازی سیستم سپرده</span>
            <input
              type="checkbox"
              checked={enableDeposits}
              onChange={(e) => setEnableDeposits(e.target.checked)}
              className="h-5 w-5"
            />
          </div>
          <Button onClick={save} className="w-full">
            <Save className="h-4 w-4 ml-1" /> ذخیره
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
