'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Button } from '@atlas/ui'

type Book = {
  id: string
  title: string
  author: string
  coverUrl: string | null
  publishedYear: number | null
  pages: number | null
}

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch(`/api/books?q=${encodeURIComponent(q)}`)
      .then((r) => r.json())
      .then((d) => setBooks(d.books ?? []))
      .finally(() => setLoading(false))
  }, [q])

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">کتاب‌ها</h1>
      </div>
      <div className="mb-6">
        <Input
          placeholder="جست‌وجوی کتاب یا نویسنده…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {loading ? (
        <p className="text-muted-foreground">در حال بارگذاری…</p>
      ) : books.length === 0 ? (
        <p className="text-muted-foreground">کتابی یافت نشد.</p>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {books.map((b) => (
            <Card key={b.id} className="overflow-hidden">
              <div className="aspect-[2/3] bg-muted">
                {b.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.coverUrl} alt={b.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                    بدون جلد
                  </div>
                )}
              </div>
              <CardContent className="p-3">
                <p className="font-medium text-sm line-clamp-2">{b.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{b.author}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
