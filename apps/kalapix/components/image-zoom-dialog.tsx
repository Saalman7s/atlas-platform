'use client'

import { Dialog, DialogContent } from '@atlas/ui'

/**
 * Full-size image preview — port of `ui.py`'s `onclick="window.open(imgSrc)"`
 * (see `loadHistory`), kept in-app as a modal instead of a new tab since the
 * `Dialog` `fullscreen` variant is already available and avoids losing the
 * caller's scroll position/filters. Shared across candidates/images/
 * snapp-matches/products pages — any grid that shows a clickable thumbnail.
 */
export function ImageZoomDialog({
  src,
  alt,
  onOpenChange,
}: {
  src: string | null
  alt?: string
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={!!src} onOpenChange={onOpenChange}>
      <DialogContent variant="fullscreen" className="flex items-center justify-center bg-background/95 p-4">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt ?? ''} className="max-h-full max-w-full object-contain" />
        )}
      </DialogContent>
    </Dialog>
  )
}
