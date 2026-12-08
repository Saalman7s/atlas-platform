'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@atlas/ui'
import { Button } from '@atlas/ui'

type Post = {
  id: string
  type: string
  body: string
  rating: number | null
  pagesRead: number | null
  createdAt: string
  liked: boolean
  saved: boolean
  user: { id: string; username: string; displayName: string | null; avatarUrl: string | null }
  book: { id: string; title: string; author: string; coverUrl: string | null }
  _count: { likes: number; comments: number }
}

const TYPE_LABELS: Record<string, string> = {
  started: 'شروع کرد به خواندن',
  finished: 'تمام کرد',
  added: 'اضافه کرد',
  rated: 'امتیاز داد',
  note: 'یادداشت',
  quote: 'نقل قول',
}

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/feed')
      .then((r) => r.json())
      .then((d) => setPosts(d.posts ?? []))
      .finally(() => setLoading(false))
  }, [])

  const toggleLike = async (postId: string) => {
    await fetch(`/api/feed/${postId}/like`, { method: 'POST' })
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, liked: !p.liked, _count: { ...p._count, likes: p.liked ? p._count.likes - 1 : p._count.likes + 1 } }
          : p
      )
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">فید اجتماعی</h1>
      {loading ? (
        <p className="text-muted-foreground">در حال بارگذاری…</p>
      ) : posts.length === 0 ? (
        <p className="text-muted-foreground">پستی وجود ندارد.</p>
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <Card key={p.id}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-sm font-bold">
                    {(p.user.displayName || p.user.username).charAt(0)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm">
                      <span className="font-medium">{p.user.displayName || p.user.username}</span>{' '}
                      <span className="text-muted-foreground">{TYPE_LABELS[p.type] ?? p.type}</span>{' '}
                      <span className="font-medium">«{p.book.title}»</span>
                    </p>
                    {p.body ? <p className="mt-2 text-sm">{p.body}</p> : null}
                    {p.rating ? <p className="mt-1 text-sm text-amber-500">{'★'.repeat(p.rating)}</p> : null}
                    <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                      <button onClick={() => toggleLike(p.id)} className={p.liked ? 'text-red-500' : ''}>
                        {p.liked ? '❤️' : '🤍'} {p._count.likes}
                      </button>
                      <span>💬 {p._count.comments}</span>
                    </div>
                  </div>
                  {p.book.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.book.coverUrl} alt={p.book.title} className="w-12 h-16 object-cover rounded" />
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
