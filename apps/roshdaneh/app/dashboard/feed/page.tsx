'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MoreHorizontal,
  ChevronLeft,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react'

interface Post {
  id: string
  type: string
  body: string
  rating: number | null
  pagesRead: number | null
  createdAt: string
  user: { id: string; username: string; displayName: string | null; avatarUrl: string | null }
  book: { id: string; title: string; author: string; coverUrl: string | null } | null
  _count: { likes: number; comments: number }
  liked: boolean
  saved: boolean
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'همین الان'
  if (mins < 60) return `${mins} دقیقه پیش`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours} ساعت پیش`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} روز پیش`
  return new Date(dateStr).toLocaleDateString('fa-IR')
}

export default function FeedPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const fetchPosts = useCallback(async (p: number) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/feed?page=${p}&limit=20`)
      if (!res.ok) {
        if (res.status === 401) throw new Error('برای دیدن فید باید وارد شوید')
        throw new Error('خطا در دریافت فید')
      }
      const data = await res.json()
      const newPosts = data.posts ?? []
      if (p === 1) setPosts(newPosts)
      else setPosts((prev) => [...prev, ...newPosts])
      setHasMore(newPosts.length >= 20)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'خطا')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPosts(1)
  }, [fetchPosts])

  const toggleLike = async (postId: string) => {
    const post = posts.find((p) => p.id === postId)
    if (!post) return
    const wasLiked = post.liked
    // optimistic update
    setPosts((ps) =>
      ps.map((p) =>
        p.id === postId
          ? { ...p, liked: !wasLiked, _count: { ...p._count, likes: wasLiked ? p._count.likes - 1 : p._count.likes + 1 } }
          : p,
      ),
    )
    try {
      const res = await fetch(`/api/feed/${postId}/like`, { method: 'POST' })
      if (!res.ok) throw new Error('failed')
      const data = await res.json()
      setPosts((ps) =>
        ps.map((p) => (p.id === postId ? { ...p, liked: data.liked } : p)),
      )
    } catch {
      // revert
      setPosts((ps) =>
        ps.map((p) =>
          p.id === postId
            ? { ...p, liked: wasLiked, _count: { ...p._count, likes: wasLiked ? p._count.likes + 1 : p._count.likes - 1 } }
            : p,
        ),
      )
    }
  }

  const toggleSave = async (postId: string) => {
    const post = posts.find((p) => p.id === postId)
    if (!post) return
    const wasSaved = post.saved
    setPosts((ps) => ps.map((p) => (p.id === postId ? { ...p, saved: !wasSaved } : p)))
    // Note: save API may not exist yet; this is optimistic
  }

  const loadMore = () => {
    const next = page + 1
    setPage(next)
    fetchPosts(next)
  }

  return (
    <div className="space-y-4 p-4 md:p-6" dir="rtl">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-black">خانه</h1>
      </div>

      {/* Compose */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
              ع
            </div>
            <Link href="/dashboard/compose" className="flex-1">
              <div className="rounded-full border border-border bg-muted/50 px-4 py-2 text-sm text-muted-foreground">
                چه چیزی در ذهن داری؟
              </div>
            </Link>
            <ImageIcon className="h-5 w-5 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>

      {/* Loading */}
      {loading && posts.length === 0 && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {/* Error */}
      {error && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-red-500 mb-2">{error}</p>
            <Button size="sm" onClick={() => fetchPosts(1)}>تلاش مجدد</Button>
          </CardContent>
        </Card>
      )}

      {/* Posts */}
      {posts.map((post) => (
        <Card key={post.id}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                {post.user.displayName?.charAt(0) || post.user.username.charAt(0)}
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">{post.user.displayName || post.user.username}</p>
                <p className="text-xs text-muted-foreground">{timeAgo(post.createdAt)}</p>
              </div>
              <button className="text-muted-foreground">
                <MoreHorizontal className="h-5 w-5" />
              </button>
            </div>
            {post.body && <p className="text-sm leading-relaxed">{post.body}</p>}
            {post.book && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                <div className="flex h-8 w-8 items-center justify-center rounded bg-primary/10">
                  <ImageIcon className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">{post.book.title}</p>
                  <p className="text-xs text-muted-foreground">{post.book.author}</p>
                </div>
              </div>
            )}
            {post.rating && (
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <span key={s} className={`text-sm ${s <= post.rating! ? 'text-amber-500' : 'text-muted-foreground'}`}>★</span>
                ))}
              </div>
            )}
            <div className="flex items-center gap-4 pt-2 border-t border-border/50">
              <button
                onClick={() => toggleLike(post.id)}
                className={`flex items-center gap-1 text-sm ${post.liked ? 'text-red-500' : 'text-muted-foreground'}`}
              >
                <Heart className={`h-4 w-4 ${post.liked ? 'fill-red-500' : ''}`} />
                {post._count.likes}
              </button>
              <button className="flex items-center gap-1 text-sm text-muted-foreground">
                <MessageCircle className="h-4 w-4" />
                {post._count.comments}
              </button>
              <button className="flex items-center gap-1 text-sm text-muted-foreground">
                <Share2 className="h-4 w-4" />
              </button>
              <button
                onClick={() => toggleSave(post.id)}
                className={`mr-auto ${post.saved ? 'text-amber-500' : 'text-muted-foreground'}`}
              >
                <Bookmark className={`h-4 w-4 ${post.saved ? 'fill-amber-500' : ''}`} />
              </button>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Empty state */}
      {!loading && posts.length === 0 && !error && (
        <Card>
          <CardContent className="p-6 text-center text-sm text-muted-foreground">
            هنوز پستی نداری. از «گفتگوی تازه» شروع کن.
          </CardContent>
        </Card>
      )}

      {/* Load more */}
      {hasMore && posts.length > 0 && (
        <div className="text-center">
          <Button variant="outline" onClick={loadMore} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'بارگذاری بیشتر'}
          </Button>
        </div>
      )}
    </div>
  )
}
