// Source: apps/kalapix/app/images/page.tsx + components/images/unverified-review.tsx
'use client'

import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Badge,
  Button,
  Card,
  CardContent,
  Container,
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
import type { KalapixCreateImageResult, KalapixMissingImageProduct, PaginatedResult } from '@/lib/types'

// ---------------------------------------------------------------------------
// Store selector options  (KPX-M8-1 / ۱۴۰۵/۰۷/۳۰)
// ---------------------------------------------------------------------------

/** Sites available as filters; "all" means no domain filter. */
const STORE_OPTIONS = [
  { value: 'o2-market.ir', label: 'اکسیژن مارکت (o2-market.ir)' },
  { value: 'all', label: 'همه سایت‌ها' },
] as const

const DEFAULT_STORE = 'o2-market.ir'

const PAGE_SIZE = 20

// ---------------------------------------------------------------------------
// Single-product image assignment form
// ---------------------------------------------------------------------------

type PendingFile = { blob: Blob; previewUrl: string; filename: string }

/** State after a successful save: holds the created image id so we can verify it. */
type SavedImage = { id: number; barcode: string; verified: boolean; previewUrl: string | null }

/** KPX-M11 — Google Images search for a product name or barcode. */
function googleImagesUrl(q: string): string {
  return `https://www.google.com/search?udm=2&q=${encodeURIComponent(q)}`
}

function ProductImageForm({
  product,
  onDone,
}: {
  product: KalapixMissingImageProduct
  onDone: () => void
}) {
  const [urlInput, setUrlInput] = useState('')
  const [pending, setPending] = useState<PendingFile | null>(null)
  const [saved, setSaved] = useState<SavedImage | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const setPendingBlob = (blob: Blob, filename: string) => {
    if (pending) URL.revokeObjectURL(pending.previewUrl)
    setPending({ blob, previewUrl: URL.createObjectURL(blob), filename })
  }

  // URL preview — fetches bytes via the existing fetch-url proxy so the
  // same image the operator sees is what gets uploaded. `blob:` URLs are
  // caught here, before any request: they only resolve inside the browser
  // tab that created them, so the kalapix-api server can never fetch one —
  // sending it anyway would just surface a confusing generic server error.
  const urlFetchMutation = useMutation({
    mutationFn: (url: string): Promise<{ ok: boolean; error?: string; ext?: string; dataUrl?: string }> => {
      if (url.startsWith('data:image/')) {
        return Promise.resolve({ ok: true, dataUrl: url, ext: `.${url.slice(11).split(/[;,]/)[0] || 'jpg'}` })
      }
      if (url.startsWith('blob:')) {
        return Promise.resolve({
          ok: false,
          error: 'آدرس blob: فقط در مرورگر خودتان معتبر است — روی عکس راست‌کلیک کنید و «Copy image» را بزنید، یا فایل را با «انتخاب فایل» بار کنید',
        })
      }
      return kalapixRequest<{ ok: boolean; error?: string; ext?: string; dataUrl?: string }>('images/fetch-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
    },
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

  // Final save — posts to POST /images with the pending blob
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!pending) throw new Error('ابتدا یک تصویر انتخاب کنید')
      const body = new FormData()
      body.append('barcode', product.barcode)
      body.append('file', pending.blob, pending.filename)
      const response = await fetch('/api/kalapix/images', { method: 'POST', body })
      const payload = (await response.json()) as KalapixCreateImageResult | { message?: string | string[]; error?: string }
      if (!response.ok || !('ok' in payload) || !payload.ok) {
        // KPX-M13 correction: Nest's ValidationPipe sends `message` as a
        // string[] — join it instead of forwarding "[object Object]"/blank.
        const raw = 'message' in payload ? payload.message : 'error' in payload ? payload.error : undefined
        const message = Array.isArray(raw) ? raw.join('؛ ') : raw
        throw new Error(message ?? 'ذخیره‌سازی ناموفق بود')
      }
      return payload as KalapixCreateImageResult
    },
    onSuccess: (result) => {
      toast.success('تصویر با موفقیت ثبت شد — می‌توانید آن را تأیید کنید')
      // Keep the saved image visible next to the verify button (KPX-M11);
      // its object URL is revoked once the card is done.
      setSaved({ id: result.image.id, barcode: result.image.barcode, verified: result.image.verified, previewUrl: pending?.previewUrl ?? null })
      setPending(null)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // Verify the just-uploaded image (KPX-M8-1 / ۱۴۰۵/۰۷/۳۰)
  const verifyMutation = useMutation({
    mutationFn: async () => {
      if (!saved) throw new Error('ابتدا تصویر را ذخیره کنید')
      const response = await fetch(`/api/kalapix/images/${saved.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify', barcode: saved.barcode }),
      })
      const payload = (await response.json()) as { ok: boolean; undoLogId?: number } | { message?: string | string[]; error?: string }
      if (!response.ok || !('ok' in payload) || !payload.ok) {
        const raw = 'message' in payload ? payload.message : 'error' in payload ? payload.error : undefined
        const message = Array.isArray(raw) ? raw.join('؛ ') : raw
        throw new Error(message ?? 'تأیید ناموفق بود')
      }
      return payload
    },
    onSuccess: () => {
      toast.success('تصویر تأیید شد و برای ارسال به فروشگاه فرستاده شد — چند دقیقه بعد در سایت دیده می‌شود')
      finishCard()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  // KPX-M12 — «پیدا نشد»: product goes to the end of the list (not removed),
  // so it stops piling up on page 1 but the next operator can still try it.
  const skipMutation = useMutation({
    mutationFn: () =>
      kalapixRequest<{ ok: boolean; imageSkipCount: number }>(`products/${product.id}/skip-image`, { method: 'POST' }),
    onSuccess: () => {
      toast.success(`«${product.name || product.barcode}» به ته فهرست رفت`)
      onDone()
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const finishCard = () => {
    if (saved?.previewUrl) URL.revokeObjectURL(saved.previewUrl)
    setSaved(null)
    onDone()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setPendingBlob(file, file.name)
    e.target.value = ''
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith('image/'))
    if (!item) return
    const blob = item.getAsFile()
    if (!blob) return
    setPendingBlob(blob, `paste.${item.type.split('/')[1] ?? 'png'}`)
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-4">
        {/* Product info */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            {product.name ? (
              <a
                href={googleImagesUrl(product.name)}
                target="_blank"
                rel="noopener noreferrer"
                title="جستجوی نام در تصاویر گوگل"
                className="font-medium text-primary hover:underline line-clamp-2"
              >
                {product.name}
              </a>
            ) : (
              <span className="font-medium text-foreground">—</span>
            )}
            <a
              href={googleImagesUrl(product.barcode)}
              target="_blank"
              rel="noopener noreferrer"
              title="جستجوی بارکد در تصاویر گوگل"
              className="font-mono text-xs text-muted-foreground hover:text-primary hover:underline"
            >
              {product.barcode}
            </a>
            {product.rawCategory && (
              <span className="text-xs text-muted-foreground">{product.rawCategory}</span>
            )}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <Badge variant="warning" className="text-[10px]">
              بدون تصویر
            </Badge>
            {product.imageSkipCount > 0 && (
              <Badge variant="secondary" className="text-[10px]">
                {product.imageSkipCount.toLocaleString('fa-IR')} بار پیدا نشد
              </Badge>
            )}
          </div>
        </div>

        {/* URL input + preview fetch */}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`url-${product.barcode}`}>آدرس تصویر (URL)</Label>
          <div className="flex gap-2">
              <Input
                id={`url-${product.barcode}`}
                dir="ltr"
                placeholder="https://…"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && urlInput.trim()) {
                    urlFetchMutation.mutate(urlInput.trim())
                  }
                }}
                className="flex-1 font-mono text-xs"
              />
              <Button
                variant="outline"
                size="sm"
                disabled={!urlInput.trim() || urlFetchMutation.isPending}
                onClick={() => urlFetchMutation.mutate(urlInput.trim())}
              >
                {urlFetchMutation.isPending ? (
                  <KeenIcon icon="spinner" className="animate-spin" />
                ) : (
                  'پیش‌نمایش'
                )}
              </Button>
          </div>
        </div>

        {/* File picker + clipboard paste */}
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <KeenIcon icon="folder-up" className="me-1.5" />
            انتخاب فایل
          </Button>
          <span className="text-xs text-muted-foreground">یا Ctrl+V برای paste از کلیپ‌بورد</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/bmp"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {/* Preview area — also catches paste events */}
        <div
          className="relative min-h-32 rounded-lg border-2 border-dashed border-border bg-muted/30 flex items-center justify-center overflow-hidden"
          onPaste={handlePaste}
          tabIndex={0}
        >
          {pending || saved?.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pending?.previewUrl ?? saved?.previewUrl ?? ''}
              alt="پیش‌نمایش"
              className="max-h-48 max-w-full object-contain"
            />
          ) : (
            <span className="text-sm text-muted-foreground">پیش‌نمایش اینجا نمایش داده می‌شود</span>
          )}
        </div>

        {/* Save button — hidden once the image has been saved */}
        {!saved && (
          <div className="flex gap-2">
          <Button
            className="flex-1"
            variant="primary"
            disabled={!pending || saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? (
              <>
                <KeenIcon icon="spinner" className="me-1.5 animate-spin" />
                در حال ذخیره…
              </>
            ) : (
              <>
                <KeenIcon icon="check" className="me-1.5" />
                ثبت تصویر
              </>
            )}
          </Button>
          <Button
            variant="outline"
            disabled={skipMutation.isPending || saveMutation.isPending}
            onClick={() => skipMutation.mutate()}
            title="عکس این کالا پیدا نشد — به ته فهرست برود"
          >
            {skipMutation.isPending ? <KeenIcon icon="spinner" className="animate-spin" /> : 'پیدا نشد'}
          </Button>
          </div>
        )}

        {/* Verify button — shown after a successful save (KPX-M8-1 / ۱۴۰۵/۰۷/۳۰) */}
        {saved && (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-muted-foreground">
              تصویر ثبت شد. پس از تأیید، خودکار به فروشگاه فرستاده می‌شود.
            </p>
            <div className="flex gap-2">
              <Button
                variant="primary"
                disabled={verifyMutation.isPending}
                onClick={() => verifyMutation.mutate()}
                className="flex-1"
              >
                {verifyMutation.isPending ? (
                  <>
                    <KeenIcon icon="spinner" className="me-1.5 animate-spin" />
                    در حال تأیید…
                  </>
                ) : (
                  <>
                    <KeenIcon icon="check-circle" className="me-1.5" />
                    تأیید
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={finishCard}
              >
                بعداً
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Main worklist page
// ---------------------------------------------------------------------------

export default function MissingImagesPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [store, setStore] = useState<string>(DEFAULT_STORE)
  const queryClient = useQueryClient()

  // Debounce search input
  const handleSearchChange = (value: string) => {
    setSearch(value)
    clearTimeout((handleSearchChange as { _t?: ReturnType<typeof setTimeout> })._t)
    ;(handleSearchChange as { _t?: ReturnType<typeof setTimeout> })._t = setTimeout(() => {
      setDebouncedSearch(value)
      setPage(1)
    }, 400)
  }

  const handleStoreChange = (value: string) => {
    setStore(value)
    setPage(1)
  }

  const query = useQuery({
    queryKey: ['kalapix', 'missing-images', page, debouncedSearch, store],
    queryFn: () => {
      const params = new URLSearchParams({ hasImage: 'false', page: String(page), limit: String(PAGE_SIZE) })
      if (debouncedSearch) params.set('search', debouncedSearch)
      if (store !== 'all') params.set('store', store)
      return kalapixRequest<PaginatedResult<KalapixMissingImageProduct>>(`products?${params.toString()}`)
    },
    placeholderData: keepPreviousData,
  })

  const items = query.data?.items ?? []
  const total = query.data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const handleProductDone = () => {
    // Invalidate to remove the product from the list on next fetch
    void queryClient.invalidateQueries({ queryKey: ['kalapix', 'missing-images'] })
    // Also invalidate the images list so the new image shows in the gallery
    void queryClient.invalidateQueries({ queryKey: ['kalapix', 'images'] })
  }

  return (
    <Container className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-foreground">فهرست کالاهای بدون تصویر</h1>
        <p className="text-sm text-muted-foreground">
          کالاهایی که روی ووکامرس زنده‌اند ولی هیچ تصویری ندارند — برای هر کالا تصویر پیدا کرده، پیش‌نمایش بگیرید و ثبت کنید.
        </p>
      </div>

      {/* Search + store filter + stats */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-4">
          <div className="flex-1 min-w-48">
            <Input
              placeholder="جستجو در نام یا بارکد…"
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>
          {/* Store selector — defaults to Oxygen (KPX-M8-1 / ۱۴۰۵/۰۷/۳۰) */}
          <Select value={store} onValueChange={handleStoreChange}>
            <SelectTrigger className="w-52 shrink-0">
              <SelectValue placeholder="فیلتر سایت" />
            </SelectTrigger>
            <SelectContent>
              {STORE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Badge variant="secondary" className="text-sm shrink-0">
            {total.toLocaleString('fa-IR')} کالا
          </Badge>
        </CardContent>
      </Card>

      {/* Loading state */}
      {query.isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-lg" />
          ))}
        </div>
      )}

      {/* Error state */}
      {query.isError && (
        <EmptyState
          title="دریافت فهرست ناموفق بود"
          description="لطفاً بعداً دوباره تلاش کنید."
        />
      )}

      {/* Empty state */}
      {!query.isLoading && !query.isError && items.length === 0 && (
        <EmptyState
          title="کالای بدون تصویر یافت نشد"
          description={debouncedSearch ? 'جستجوی دیگری امتحان کنید.' : 'همهٔ کالاهای زنده تصویر دارند!'}
        />
      )}

      {/* Product grid */}
      {!query.isLoading && items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((product) => (
            <ProductImageForm
              key={product.barcode}
              product={product}
              onDone={handleProductDone}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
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
    </Container>
  )
}
