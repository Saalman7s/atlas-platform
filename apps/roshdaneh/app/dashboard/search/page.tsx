'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Search, ChevronLeft, BookOpen, User, MessageSquare, FileText } from 'lucide-react'

interface SearchResult {
  id: string
  type: 'book' | 'user' | 'post' | 'message'
  title: string
  subtitle: string
}

const allResults: SearchResult[] = [
  { id: '1', type: 'book', title: 'رشد', subtitle: 'Carol Dweck' },
  { id: '2', type: 'book', title: 'عادت‌های اتمی', subtitle: 'James Clear' },
  { id: '3', type: 'user', title: 'علی رضایی', subtitle: '@ali_r' },
  { id: '4', type: 'user', title: 'فاطمه محمدی', subtitle: '@fatemeh_m' },
  { id: '5', type: 'post', title: 'چالش ۳۰ روزهٔ مطالعه', subtitle: 'حسین کریمی' },
  { id: '6', type: 'message', title: 'گفتگو با علی رضایی', subtitle: 'سلام، کتاب رو خوندی؟' },
]

const typeIcon = (type: string) => {
  if (type === 'book') return BookOpen
  if (type === 'user') return User
  if (type === 'post') return FileText
  return MessageSquare
}

const typeLabel = (type: string) => {
  if (type === 'book') return 'کتاب'
  if (type === 'user') return 'کاربر'
  if (type === 'post') return 'پست'
  return 'پیام'
}

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('همه')

  const filters = ['همه', 'کتاب', 'کاربر', 'پست', 'پیام']

  const filtered = allResults.filter((r) => {
    const matchQuery = !query || r.title.includes(query) || r.subtitle.includes(query)
    const matchFilter = filter === 'همه' || typeLabel(r.type) === filter
    return matchQuery && matchFilter
  })

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">جستجو</h1>
      </div>

      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <input
          className="w-full rounded-lg border border-border bg-background pr-10 pl-3 py-2 text-sm"
          placeholder="جستجو در کتاب‌ها، کاربران، پست‌ها..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${
              filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map((r) => {
          const Icon = typeIcon(r.type)
          return (
            <Card key={r.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm">{r.title}</p>
                  <p className="text-xs text-muted-foreground">{r.subtitle}</p>
                </div>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                  {typeLabel(r.type)}
                </span>
              </CardContent>
            </Card>
          )
        })}
        {filtered.length === 0 && (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              نتیجه‌ای یافت نشد.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
