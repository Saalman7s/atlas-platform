'use client'

import { useEffect, useState } from 'react'

export default function RoshdanehPlusPage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <h1 className="text-lg font-bold">رشدواره پلاس</h1>
        <p className="text-sm text-muted-foreground">سامانهٔ میزبان — مدیریت تنانت‌ها و اعضا</p>
      </div>
      {mounted ? (
        <iframe
          src="http://127.0.0.1:3006/"
          title="رشدواره پلاس — سامانهٔ میزبان"
          className="h-[calc(100vh-8rem)] w-full border-0"
          allow="clipboard-read; clipboard-write"
        />
      ) : (
        <div className="flex items-center justify-center p-12">
          <p className="text-muted-foreground">در حال بارگذاری…</p>
        </div>
      )}
    </div>
  )
}