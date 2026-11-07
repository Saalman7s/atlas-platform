'use client'

/**
 * File attachment tiles for session transcript messages.
 * Card SMO-M35/G.
 *
 * Layout follows Metronic 9.5.0 chat-message.tsx tokens:
 *   bubble toolbar: `flex items-center gap-1 mt-3 pt-3 border-t border-border`
 *   Button for the corner download: `variant="ghost" size="icon" className="size-7 h-7"`
 * Tiles are fixed 24-unit squares (size-24), flex-wrapped with gap-2.
 * Images show a thumbnail (object-cover); other types show the format SVG icon.
 * Clicking the tile downloads (or opens pdf in new tab); the corner button always downloads.
 *
 * Persian strings live in this file — strings.ts is owned by card C.
 */

import { Button, KeenIcon } from '@atlas/ui'
import { fileIconFor } from '../file-icon'
import type { ConsoleTranscriptFile } from '@/lib/console/types'
import { toPersianDigits } from '../strings'

// ─── localised strings ────────────────────────────────────────────────────────
const fileAttachmentStrings = {
  downloadFile: 'دانلود فایل',
  openFile: 'مشاهده فایل',
} as const

// ─── formatFileSize (moved from session-chat.tsx) ────────────────────────────

export function formatFileSize(bytes: number | null): string {
  if (bytes === null || bytes < 0) return ''
  if (bytes < 1024) return toPersianDigits(String(bytes)) + ' B'
  if (bytes < 1024 * 1024) return toPersianDigits(String(Math.round(bytes / 1024))) + ' KB'
  return toPersianDigits((bytes / (1024 * 1024)).toFixed(1)) + ' MB'
}

// ─── FileAttachments component ────────────────────────────────────────────────

export interface FileAttachmentsProps {
  files: ConsoleTranscriptFile[]
  station: string
  shortId: string
  instance: string | undefined
}

export function FileAttachments({ files, station, shortId, instance }: FileAttachmentsProps) {
  const instanceParam = instance ? `&instance=${encodeURIComponent(instance)}` : ''

  return (
    <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
      {files.map((file) => {
        const url = `/api/console/sessions/${station}/${shortId}/file?path=${encodeURIComponent(file.path)}${instanceParam}`
        const { icon, isImage } = fileIconFor({ name: file.name, mime: file.mime })
        const isPdf = file.mime === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
        const tileProps = isPdf
          ? { href: url, target: '_blank' as const, rel: 'noopener noreferrer' }
          : { href: url, download: file.name }
        const sizeLabel = formatFileSize(file.size)

        return (
          <div
            key={file.path}
            className="group relative flex flex-col items-center"
            style={{ width: '6rem' }}
            title={file.name}
          >
            {/* Tile — fixed 6rem × 6rem (size-24) */}
            <a
              {...tileProps}
              className="relative flex size-24 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40 hover:bg-muted/70 transition-colors"
              aria-label={isPdf ? fileAttachmentStrings.openFile : fileAttachmentStrings.downloadFile}
            >
              {isImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={url}
                  alt={file.name}
                  className="size-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={icon}
                  alt=""
                  aria-hidden="true"
                  className="size-10 object-contain"
                />
              )}

              {/* Corner download button — always download, even for pdf */}
              <a
                href={url}
                download={file.name}
                onClick={(e) => e.stopPropagation()}
                aria-label={fileAttachmentStrings.downloadFile}
                className="absolute top-1 end-1 opacity-70 group-hover:opacity-100 focus-within:opacity-100"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7 h-7 bg-background/80 backdrop-blur-sm shadow-sm"
                  tabIndex={-1}
                  asChild
                >
                  <span>
                    <KeenIcon icon="file-down" className="text-xs" />
                  </span>
                </Button>
              </a>
            </a>

            {/* File name — max two lines, truncated */}
            <span
              className="mt-1 w-full break-words text-center text-[0.6875rem] leading-tight line-clamp-2"
              title={file.name}
            >
              {file.name}
            </span>

            {/* File size */}
            {sizeLabel && (
              <span className="text-[0.625rem] text-muted-foreground">{sizeLabel}</span>
            )}
          </div>
        )
      })}
    </div>
  )
}
