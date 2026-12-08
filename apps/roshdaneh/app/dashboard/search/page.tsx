'use client'
import { useState } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { Input } from '@atlas/ui'
export default function SearchPage() {
  const [q, setQ] = useState('')
  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">جست‌وجو</h1>
      <Input placeholder="جست‌وجوی کتاب، کاربر یا پست…" value={q} onChange={(e) => setQ(e.target.value)} />
      <p className="text-muted-foreground mt-4 text-sm">نتایج برای «{q}» نمایش داده می‌شود.</p>
    </div>
  )
}
