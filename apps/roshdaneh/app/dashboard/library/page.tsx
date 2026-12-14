'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@atlas/ui'

type Entry = {
  id: string
  status: string
  pagesRead: number
  book: { id: string; title: string; author: string; coverUrl: string | null; pages: number | null }
}

const STATUS_LABELS: Record<string, string> = {
  want_to_read: 'می‌خواهم بخوانم',
  reading: 'در حال خواندن',
  read: 'خوانده‌ام',
  abandoned: 'نیمه‌تمام',
}

export default function LibraryPage() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')

  useEffect(() => {
    setLoading(true)
    const url = tab === 'all' ? '/api/library' : `/api/library?status=${tab}`
    fetch(url)
      .then((r) => r.json())
      .then((d) => setEntries(d.entries ?? []))
      .finally(() => setLoading(false))
  }, [tab])

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">کتابخانهٔ من</h1>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="all">همه</TabsTrigger>
          <TabsTrigger value="reading">در حال خواندن</TabsTrigger>
          <TabsTrigger value="want_to_read">می‌خواهم بخوانم</TabsTrigger>
          <TabsTrigger value="read">خوانده‌ام</TabsTrigger>
          <TabsTrigger value="abandoned">نیمه‌تمام</TabsTrigger>
        </TabsList>
        <TabsContent value={tab}>
          {loading ? (
            <p className="text-muted-foreground">در حال بارگذاری…</p>
          ) : entries.length === 0 ? (
            <p className="text-muted-foreground">کتابی در این دسته نیست.</p>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {entries.map((e) => (
                <Card key={e.id} className="overflow-hidden">
                  <div className="aspect-[2/3] bg-muted">
                    {e.book.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={e.book.coverUrl} alt={e.book.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                        بدون جلد
                      </div>
                    )}
                  </div>
                  <CardContent className="p-3">
                    <p className="font-medium text-sm line-clamp-2">{e.book.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{e.book.author}</p>
                    <p className="text-xs text-primary mt-1">{STATUS_LABELS[e.status] ?? e.status}</p>
                    {e.book.pages ? (
                      <p className="text-xs text-muted-foreground">
                        {e.pagesRead}/{e.book.pages} صفحه
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
