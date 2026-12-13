'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { useDebounce } from '@/hooks/use-debounce'

type Book = {
  id: string
  title: string
  author: string
  coverUrl: string | null
  publishedYear: number | null
  pages: number | null
}

export default function BooksPage() {
  const [q, setQ] = useState('')
  const search = useDebounce(q.trim())
  const { data: books = [], isPending, isError } = useQuery({
    queryKey: ['book-catalog', search],
    async queryFn({ signal }): Promise<Book[]> {
      const response = await fetch(`/api/books?q=${encodeURIComponent(search)}`, { signal })
      if (!response.ok) throw new Error('دریافت فهرست کتاب‌ها انجام نشد.')
      const data = await response.json() as { books: Book[] }
      return data.books
    },
  })

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">کتاب‌ها</h1>
      </div>
      <div className="mb-6">
        <Input
          aria-label="جست‌وجوی کتاب یا نویسنده"
          placeholder="جست‌وجوی کتاب یا نویسنده…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {isPending || search !== q.trim() ? (
        <p role="status" className="text-muted-foreground">در حال بارگذاری…</p>
      ) : isError ? (
        <p className="text-muted-foreground">دریافت فهرست کتاب‌ها انجام نشد.</p>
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
