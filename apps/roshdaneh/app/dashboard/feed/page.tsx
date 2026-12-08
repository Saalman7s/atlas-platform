'use client'

import { useState } from 'react'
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
} from 'lucide-react'

interface Post {
  id: string
  author: string
  avatar: string
  time: string
  content: string
  likes: number
  comments: number
  liked: boolean
  saved: boolean
}

const initialPosts: Post[] = [
  {
    id: '1',
    author: 'علی رضایی',
    avatar: 'ع',
    time: '۲ ساعت پیش',
    content: 'امروز فصل سوم کتاب «رشد» رو تموم کردم. بسیار الهام‌بخش بود! 📚',
    likes: 12,
    comments: 4,
    liked: false,
    saved: false,
  },
  {
    id: '2',
    author: 'فاطمه محمدی',
    avatar: 'ف',
    time: '۵ ساعت پیش',
    content: 'جلسهٔ حلقهٔ مطالعاتی فردا ساعت ۱۸ در کتابخانه برگزار می‌شود. همهٔ دوستان دعوت‌اند.',
    likes: 8,
    comments: 2,
    liked: true,
    saved: true,
  },
  {
    id: '3',
    author: 'حسین کریمی',
    avatar: 'ح',
    time: 'دیروز',
    content: 'چالش ۳۰ روزهٔ مطالعه شروع شد! هر روز حداقل ۲۰ صفحه بخوانید.',
    likes: 25,
    comments: 7,
    liked: false,
    saved: false,
  },
]

export default function FeedPage() {
  const [posts, setPosts] = useState(initialPosts)

  const toggleLike = (id: string) => {
    setPosts((p) =>
      p.map((x) =>
        x.id === id ? { ...x, liked: !x.liked, likes: x.liked ? x.likes - 1 : x.likes + 1 } : x,
      ),
    )
  }

  const toggleSave = (id: string) => {
    setPosts((p) => p.map((x) => (x.id === id ? { ...x, saved: !x.saved } : x)))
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

      {/* Posts */}
      {posts.map((post) => (
        <Card key={post.id}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                {post.avatar}
              </div>
              <div className="flex-1">
                <p className="font-bold text-sm">{post.author}</p>
                <p className="text-xs text-muted-foreground">{post.time}</p>
              </div>
              <button className="text-muted-foreground">
                <MoreHorizontal className="h-5 w-5" />
              </button>
            </div>
            <p className="text-sm leading-relaxed">{post.content}</p>
            <div className="flex items-center gap-4 pt-2 border-t border-border/50">
              <button
                onClick={() => toggleLike(post.id)}
                className={`flex items-center gap-1 text-sm ${post.liked ? 'text-red-500' : 'text-muted-foreground'}`}
              >
                <Heart className={`h-4 w-4 ${post.liked ? 'fill-red-500' : ''}`} />
                {post.likes}
              </button>
              <button className="flex items-center gap-1 text-sm text-muted-foreground">
                <MessageCircle className="h-4 w-4" />
                {post.comments}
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
    </div>
  )
}
