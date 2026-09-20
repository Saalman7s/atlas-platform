'use client'

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent, CardFooter,
  Button, Input, Label, Textarea, Badge,
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader,
  AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
} from '@atlas/ui'
import { lawyerPostSchema, type LawyerPostInput } from '@/lib/validations/post'
import type { LawyerPost } from '@/lib/db'
import { TiptapEditor } from './tiptap-editor'

const STATUS_LABEL: Record<string, { label: string; variant: 'secondary' | 'primary' | 'success' }> = {
  DRAFT: { label: 'پیش‌نویس', variant: 'secondary' },
  SUBMITTED: { label: 'در صف بررسی', variant: 'primary' },
  PUBLISHED: { label: 'منتشرشده', variant: 'success' },
}

interface PostEditorProps {
  post: LawyerPost | null // null = مقاله‌ی جدید
  profileSlug: string
}

export function PostEditor({ post, profileSlug }: PostEditorProps) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  const {
    register, handleSubmit, watch, setValue, formState: { errors },
  } = useForm<LawyerPostInput>({
    resolver: zodResolver(lawyerPostSchema),
    defaultValues: {
      title: post?.title ?? '',
      excerpt: post?.excerpt ?? '',
      contentHtml: post?.contentHtml ?? '',
      coverUrl: post?.coverUrl ?? '',
      metaTitle: post?.metaTitle ?? '',
      metaDescription: post?.metaDescription ?? '',
    },
  })

  const contentHtml = watch('contentHtml')
  const status = post?.status ?? 'DRAFT'
  const readOnly = status === 'SUBMITTED'
  const statusInfo = STATUS_LABEL[status]

  async function onSave(values: LawyerPostInput) {
    setBusy(true)
    try {
      if (!post) {
        const res = await fetch('/api/content/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values),
        })
        const json = await res.json()
        if (!json.success) {
          toast.error(json.error || 'خطا در ایجاد مقاله')
          return
        }
        toast.success('پیش‌نویس ایجاد شد')
        router.push(`/dashboard/content/${json.data.id}`)
        router.refresh()
        return
      }

      const res = await fetch(`/api/content/posts/${post.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ذخیره‌ی مقاله')
        return
      }
      toast.success(
        post.status === 'PUBLISHED' && json.data.status === 'DRAFT'
          ? 'تغییرات ذخیره شد — چون مقاله منتشرشده بود، برای اعمال باید دوباره برای بررسی ارسال شود.'
          : 'تغییرات ذخیره شد'
      )
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  async function onSubmitForReview() {
    if (!post) return
    setBusy(true)
    try {
      const res = await fetch(`/api/content/posts/${post.id}/submit`, { method: 'POST' })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ارسال مقاله')
        return
      }
      toast.success('مقاله برای بررسی مدیر سامانه ارسال شد')
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  async function onDelete() {
    if (!post) return
    setBusy(true)
    try {
      const res = await fetch(`/api/content/posts/${post.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در حذف مقاله')
        return
      }
      toast.success('پیش‌نویس حذف شد')
      router.push('/dashboard/content')
      router.refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSave)} className="space-y-5">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
            {post?.status === 'PUBLISHED' && (
              <Button asChild variant="outline" size="sm">
                <Link href={`/vakil/${profileSlug}/${post.slug}`} target="_blank">
                  مشاهده‌ی صفحه‌ی عمومی
                </Link>
              </Button>
            )}
          </div>
        </CardContent>
        {post?.rejectedReason && (
          <CardContent className="border-t pt-4">
            <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning-foreground">
              این مقاله نیاز به بازبینی دارد: {post.rejectedReason}
            </div>
          </CardContent>
        )}
        {readOnly && (
          <CardContent className="border-t pt-4">
            <div className="rounded-lg border border-info/30 bg-info/10 p-3 text-sm text-info-foreground">
              مقاله در صف بررسی مدیر سامانه است و تا مشخص‌شدن نتیجه قابل ویرایش نیست.
            </div>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>مقاله</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">عنوان</Label>
            <Input id="title" disabled={readOnly} {...register('title')} />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="excerpt">خلاصه (اختیاری)</Label>
            <Textarea id="excerpt" rows={2} disabled={readOnly} {...register('excerpt')} />
            {errors.excerpt && <p className="text-xs text-destructive">{errors.excerpt.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label>متن مقاله</Label>
            <TiptapEditor
              value={contentHtml}
              onChange={(html) => setValue('contentHtml', html, { shouldDirty: true })}
              disabled={readOnly}
            />
            {errors.contentHtml && <p className="text-xs text-destructive">{errors.contentHtml.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="coverUrl">آدرس تصویر کاور (اختیاری)</Label>
            <Input id="coverUrl" dir="ltr" disabled={readOnly} {...register('coverUrl')} />
            {errors.coverUrl && <p className="text-xs text-destructive">{errors.coverUrl.message}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>سئو (اختیاری)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="metaTitle">عنوان متا</Label>
            <Input id="metaTitle" disabled={readOnly} {...register('metaTitle')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="metaDescription">توضیح متا</Label>
            <Textarea id="metaDescription" rows={2} disabled={readOnly} {...register('metaDescription')} />
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap justify-between gap-2 border-t pt-4">
          <div>
            {post && status === 'DRAFT' && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button type="button" variant="destructive" size="sm" disabled={busy}>
                    حذف پیش‌نویس
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>حذف این مقاله؟</AlertDialogTitle>
                    <AlertDialogDescription>این عمل قابل بازگشت نیست.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>انصراف</AlertDialogCancel>
                    <AlertDialogAction onClick={onDelete}>حذف</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="submit" variant="outline" disabled={readOnly || busy}>
              ذخیره‌ی پیش‌نویس
            </Button>
            {post && status !== 'SUBMITTED' && (
              <Button type="button" variant="primary" disabled={busy} onClick={onSubmitForReview}>
                ارسال برای بررسی
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>
    </form>
  )
}
