'use client'

import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Input,
  KeenIcon,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
} from '@atlas/ui'
import { kalapixRequest } from '@/lib/kalapix-client'
import { useUndoToast } from '@/hooks/use-undo-toast'
import { ImageZoomDialog } from '@/components/image-zoom-dialog'
import type { KalapixReplaceResult, KalapixUnverifiedImage, KalapixUnverifiedImagesResult } from '@/lib/types'

const PAGE_SIZE = 24

type PendingFile = { blob: Blob; previewUrl: string; filename: string }

/**
 * File upload / clipboard paste / URL fetch all converge here into one
 * `pendingFile` blob, which the confirm button then uploads to the same
 * `POST /images/:id/replace` endpoint (mirrors how the backend already
 * treats all three origins identically once bytes reach it).
 */
function ReplaceDialog({
  image,
  onOpenChange,
  onDone,
}: {
  image: KalapixUnverifiedImage | null
  onOpenChange: (open: boolean) => void
  onDone: (undoLogId: number) => void
}) {
  const [slot, setSlot] = useState<'1' | '2' | 'swap'>('1')
  const [pending, setPending] = useState<PendingFile | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const setPendingBlob = (blob: Blob, filename: string) => {
    if (pending) URL.revokeObjectURL(pending.previewUrl)
    setPending({ blob, previewUrl: URL.createObjectURL(blob), filename })
  }

  const urlFetchMutation = useMutation({
    mutationFn: (url: string) =>
      kalapixRequest<{ ok: boolean; error?: string; ext?: string; dataUrl?: string }>('images/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      }),
    onSuccess: async (result) => {
      if (!result.ok || !result.dataUrl) {
        toast.error(result.error ?? 'دریافت تصویر از URL ناموفق بود')
        return
      }
      const blob = await fetch(result.dataUrl).then((r) => r.blob())
      setPendingBlob(blob, `url-fetch${result.ext ?? '.jpg'}`)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const replaceMutation = useMutation({
    mutationFn: async () => {
      if (!image || !pending) throw new Error('ابتدا یک تصویر انتخاب کنید')
      const body = new FormData()
      body.append('file', pending.blob, pending.filename)
      body.append('slot', slot)
      const response = await fetch(`/api/kalapix/images/${image.id}/replace`, { method: 'POST', body })
      const payload = (await response.json()) as KalapixReplaceResult | { message?: string; error?: string }
      if (!response.ok || !('ok' in payload) || !payload.ok) {
        const message = 'message' in payload ? payload.message : 'error' in payload ? payload.error : undefined
        throw new Error(message ?? 'جایگزینی ناموفق بود')
      }
      return payload
    },
    onSuccess: (result) => {
      onDone(result.undoLogId)
      close()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const close = () => {
    if (pending) URL.revokeObjectURL(pending.previewUrl)
    setPending(null)
    setUrlInput('')
    setSlot('1')
    onOpenChange(false)
  }

  const pasteFromClipboard = async () => {
    try {
      const items = await navigator.clipboard.read()
      for (const item of items) {
        const imageType = item.types.find((t) => t.startsWith('image/'))
        if (imageType) {
          const blob = await item.getType(imageType)
          setPendingBlob(blob, `clipboard.${imageType.split('/')[1] ?? 'jpg'}`)
          return
        }
      }
      toast.error('تصویری در کلیپ‌بورد یافت نشد')
    } catch {
      toast.error('دسترسی به کلیپ‌بورد ممکن نشد — مجوز مرورگر را بررسی کنید')
    }
  }

  return (
    <Dialog open={!!image} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>جایگزینی تصویر — {image?.barcode}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>مقصد جایگزینی</Label>
            <Select value={slot} onValueChange={(v) => setSlot(v as typeof slot)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">جایگزینی تصویر اصلی</SelectItem>
                <SelectItem value="2">افزودن/جایگزینی تصویر دوم</SelectItem>
                <SelectItem value="swap">جایگزینی اصلی — قبلی به‌عنوان دوم نگه داشته شود</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => fileInputRef.current?.click()}>
              <KeenIcon icon="picture" className="me-1.5" /> انتخاب فایل
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) setPendingBlob(file, file.name)
                e.target.value = ''
              }}
            />
            <Button size="sm" variant="outline" onClick={pasteFromClipboard}>
              <KeenIcon icon="copy" className="me-1.5" /> چسباندن از کلیپ‌بورد
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Input
              placeholder="https://..."
              dir="ltr"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="flex-1"
            />
            <Button
              size="sm"
              variant="outline"
              disabled={!urlInput.trim() || urlFetchMutation.isPending}
              onClick={() => urlFetchMutation.mutate(urlInput.trim())}
            >
              {urlFetchMutation.isPending ? 'در حال دریافت…' : 'دریافت از URL'}
            </Button>
          </div>

          {pending && (
            <div className="flex items-center gap-3 rounded-lg border p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pending.previewUrl} alt="پیش‌نمایش" className="size-20 rounded object-cover" />
              <span className="text-xs text-muted-foreground truncate">{pending.filename}</span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close}>
            انصراف
          </Button>
          <Button disabled={!pending || replaceMutation.isPending} onClick={() => replaceMutation.mutate()}>
            {replaceMutation.isPending ? 'در حال اعمال…' : 'اعمال جایگزینی'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/**
 * The manual single-image QA queue — google-sourced images awaiting
 * verify/reject/replace. Every mutation here reports success through
 * `useUndoToast`'s `notifyWithUndo` so an operator can safely try an
 * action and revert it (verify/reject/replace all record an `UndoLog` row
 * server-side — see `services/kalapix-api/src/images/images.service.ts`).
 */
export function UnverifiedImageReview() {
  const [page, setPage] = useState(1)
  const [zoomUrl, setZoomUrl] = useState<string | null>(null)
  const [replaceTarget, setReplaceTarget] = useState<KalapixUnverifiedImage | null>(null)
  const queryClient = useQueryClient()
  const { notifyWithUndo } = useUndoToast()

  const query = useQuery({
    queryKey: ['kalapix', 'images', 'unverified', page],
    queryFn: () => kalapixRequest<KalapixUnverifiedImagesResult>(`images/unverified?page=${page}&perPage=${PAGE_SIZE}`),
  })

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['kalapix', 'images', 'unverified'] })

  const verifyMutation = useMutation({
    mutationFn: ({ id, barcode, action }: { id: number; barcode: string; action: 'verify' | 'reject' }) =>
      kalapixRequest<{ ok: boolean; undoLogId?: number }>(`images/${id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, barcode }),
      }),
    onSuccess: (result, { action }) => {
      if (!result.ok) {
        toast.error('عملیات ناموفق بود — این تصویر ممکن است قبلاً تغییر کرده باشد')
        invalidate()
        return
      }
      notifyWithUndo(action === 'verify' ? 'تصویر تأیید شد' : 'تصویر رد شد', result.undoLogId, invalidate)
      invalidate()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="flex flex-col gap-4">
      {query.isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-lg" />
          ))}
        </div>
      ) : query.isError ? (
        <EmptyState title="دریافت تصاویر ناموفق بود" description="لطفاً بعداً دوباره تلاش کنید." />
      ) : items.length === 0 ? (
        <EmptyState title="تصویر تأییدنشده‌ای باقی نمانده" description="همه‌ی تصاویر گوگل بررسی شده‌اند." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((image) => (
            <Card key={image.id} className="overflow-hidden">
              <div
                className="aspect-square bg-muted flex items-center justify-center overflow-hidden cursor-zoom-in"
                onClick={() => image.imageUrl && setZoomUrl(image.imageUrl)}
              >
                {image.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image.imageUrl} alt={image.barcode} className="size-full object-cover" />
                ) : (
                  <KeenIcon icon="picture" className="text-3xl text-muted-foreground" />
                )}
              </div>
              <CardContent className="flex flex-col gap-2 p-3">
                <span className="font-mono text-xs text-foreground truncate">{image.barcode}</span>
                <span className="text-xs text-muted-foreground truncate">{image.productName ?? '—'}</span>
                <div className="flex flex-wrap gap-1">
                  {image.mahakCode != null && (
                    <Badge variant="secondary" className="text-[10px]">
                      ملاک: {image.mahakCode}
                    </Badge>
                  )}
                  {image.wcSyncStatus && (
                    <Badge variant="secondary" className="text-[10px]">
                      {image.wcSyncStatus}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={verifyMutation.isPending}
                    onClick={() => verifyMutation.mutate({ id: image.id, barcode: image.barcode, action: 'verify' })}
                  >
                    <KeenIcon icon="check" className="me-1" /> تأیید
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    disabled={verifyMutation.isPending}
                    onClick={() => verifyMutation.mutate({ id: image.id, barcode: image.barcode, action: 'reject' })}
                  >
                    <KeenIcon icon="cross" className="me-1" /> رد
                  </Button>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setReplaceTarget(image)}>
                  جایگزینی تصویر
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            قبلی
          </Button>
          <span className="text-sm text-muted-foreground">
            صفحه {page} از {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            بعدی
          </Button>
        </div>
      )}

      <ImageZoomDialog src={zoomUrl} onOpenChange={(open) => !open && setZoomUrl(null)} />
      <ReplaceDialog
        image={replaceTarget}
        onOpenChange={(open) => !open && setReplaceTarget(null)}
        onDone={(undoLogId) => {
          notifyWithUndo('تصویر جایگزین شد', undoLogId, invalidate)
          invalidate()
          setReplaceTarget(null)
        }}
      />
    </div>
  )
}
