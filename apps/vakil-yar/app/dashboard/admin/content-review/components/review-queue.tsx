'use client'

import { useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
  Button, Badge, Textarea,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter,
  EmptyState,
} from '@atlas/ui'
import type { LawyerPost, LawyerProfile, User } from '@/lib/db'

type QueuePost = LawyerPost & { profile: LawyerProfile & { user: User } }

export function ReviewQueue({ posts: initialPosts }: { posts: QueuePost[] }) {
  const [posts, setPosts] = useState(initialPosts)
  const [rejectTarget, setRejectTarget] = useState<QueuePost | null>(null)
  const [reason, setReason] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  async function approve(post: QueuePost) {
    setBusyId(post.id)
    try {
      const res = await fetch(`/api/admin/content-review/${post.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در تأیید مقاله')
        return
      }
      setPosts((prev) => prev.filter((p) => p.id !== post.id))
      toast.success(`مقاله‌ی «${post.title}» منتشر شد`)
    } finally {
      setBusyId(null)
    }
  }

  async function submitReject() {
    if (!rejectTarget) return
    if (reason.trim().length < 5) {
      toast.error('دلیل رد باید حداقل ۵ کاراکتر باشد')
      return
    }
    setBusyId(rejectTarget.id)
    try {
      const res = await fetch(`/api/admin/content-review/${rejectTarget.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', reason }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در رد مقاله')
        return
      }
      setPosts((prev) => prev.filter((p) => p.id !== rejectTarget.id))
      toast.success(`مقاله‌ی «${rejectTarget.title}» به وکیل بازگردانده شد`)
      setRejectTarget(null)
      setReason('')
    } finally {
      setBusyId(null)
    }
  }

  if (posts.length === 0) {
    return <EmptyState art="inbox" title="صف بررسی خالی است" description="در حال حاضر مقاله‌ای در انتظار بررسی نیست." />
  }

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <Card key={post.id}>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{post.title}</CardTitle>
            <Badge variant="primary">در صف بررسی</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="text-xs text-muted-foreground">
              نویسنده: {post.profile.user.fullName}
            </div>
            {post.excerpt && <p className="text-sm text-muted-foreground">{post.excerpt}</p>}
            <div
              className="prose prose-sm dark:prose-invert max-w-none rounded-lg border border-input p-3"
              dangerouslySetInnerHTML={{ __html: post.contentHtml }}
            />
            <div className="flex flex-wrap gap-2 pt-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/vakil/${post.profile.slug}/${post.slug}?preview=1`} target="_blank">پیش‌نمایش</Link>
              </Button>
              <Button size="sm" variant="primary" disabled={busyId === post.id} onClick={() => approve(post)}>
                تأیید و انتشار
              </Button>
              <Button size="sm" variant="destructive" disabled={busyId === post.id} onClick={() => setRejectTarget(post)}>
                رد و بازگشت برای اصلاح
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <Dialog open={!!rejectTarget} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>دلیل بازگشت برای اصلاح</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <Textarea
              rows={4}
              placeholder="مثلاً: محتوا با مقررات تبلیغاتی کانون وکلا مغایرت دارد"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>لغو</Button>
            <Button variant="primary" disabled={!!busyId} onClick={submitReject}>ثبت و بازگشت به وکیل</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
