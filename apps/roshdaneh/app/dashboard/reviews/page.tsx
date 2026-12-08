'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { Star, ChevronLeft, BookOpen, User } from 'lucide-react'

interface Review {
  id: string
  book: string
  author: string
  reviewer: string
  rating: number
  text: string
  date: string
}

const reviews: Review[] = [
  { id: '1', book: 'رشد', author: 'Carol Dweck', reviewer: 'علی رضایی', rating: 5, text: 'کتاب بسیار الهام‌بخشی است. ذهنیت رشد را به خوبی توضیح می‌دهد.', date: '۱۵ تیر' },
  { id: '2', book: 'عادت‌های اتمی', author: 'James Clear', reviewer: 'فاطمه محمدی', rating: 4, text: 'روش‌های عملی برای ساختن عادت‌های خوب. بسیار کاربردی.', date: '۱۲ تیر' },
  { id: '3', book: 'تفکر، سریع و کند', author: 'Daniel Kahneman', reviewer: 'حسین کریمی', rating: 4, text: 'عمیق و فکربرانگیز. نیاز به تمرکز بالا دارد.', date: '۸ تیر' },
]

export default function ReviewsPage() {
  const [filter, setFilter] = useState('همه')

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">نقدها</h1>
      </div>

      <div className="flex gap-2">
        {['همه', 'جدیدترین', 'محبوب‌ترین'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-sm ${
              filter === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {reviews.map((r) => (
          <Card key={r.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10">
                  <BookOpen className="h-5 w-5 text-amber-500" />
                </div>
                <div className="flex-1">
                  <p className="font-bold">{r.book}</p>
                  <p className="text-xs text-muted-foreground">{r.author}</p>
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-4 w-4 ${s <= r.rating ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground'}`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{r.text}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <User className="h-3 w-3" />
                <span>{r.reviewer}</span>
                <span>•</span>
                <span>{r.date}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
