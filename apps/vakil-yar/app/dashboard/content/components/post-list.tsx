'use client'

import Link from 'next/link'
import { Card, CardContent, Badge, Button, EmptyState } from '@atlas/ui'
import type { LawyerPost } from '@/lib/db'

const STATUS_LABEL: Record<string, { label: string; variant: 'secondary' | 'primary' | 'success' }> = {
  DRAFT: { label: 'پیش‌نویس', variant: 'secondary' },
  SUBMITTED: { label: 'در صف بررسی', variant: 'primary' },
  PUBLISHED: { label: 'منتشرشده', variant: 'success' },
}

export function PostList({ posts }: { posts: LawyerPost[] }) {
  if (posts.length === 0) {
    return (
      <EmptyState
        art="documents"
        title="هنوز مقاله‌ای ننوشته‌اید"
        description="اولین مقاله‌ی حقوقی خود را بنویسید — پس از تأیید مدیر سامانه، ذیل پروفایل عمومی شما منتشر می‌شود."
      />
    )
  }

  return (
    <div className="space-y-3">
      {posts.map((post) => {
        const statusInfo = STATUS_LABEL[post.status]
        return (
          <Card key={post.id}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{post.title}</span>
                  <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                </div>
                {post.excerpt && <p className="text-sm text-muted-foreground">{post.excerpt}</p>}
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href={`/dashboard/content/${post.id}`}>ویرایش</Link>
              </Button>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
