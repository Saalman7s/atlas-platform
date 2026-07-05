// Source: apps/mizban/components/common/camera-scan-dialog.tsx (ساختار دسترسی به دوربین)
'use client'

import { useEffect, useRef, useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody, DialogFooter } from '@/components/ui/dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'

type PhotoCaptureDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCaptured: (dataUrl: string) => void
}

export function PhotoCaptureDialog({ open, onOpenChange, onCaptured }: PhotoCaptureDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    // eslint-disable-next-line react-hooks/set-state-in-effect -- resets state before starting camera access (external system)
    setError(null)
    setReady(false)

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } },
        })
        if (cancelled || !videoRef.current) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        streamRef.current = stream
        videoRef.current.srcObject = stream
        await videoRef.current.play()
        if (!cancelled) setReady(true)
      } catch {
        if (!cancelled) setError('دسترسی به دوربین ممکن نشد. اجازه‌ی دسترسی را بررسی کنید.')
      }
    }

    start()

    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [open])

  function handleCapture() {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    onCaptured(canvas.toDataURL('image/jpeg', 0.85))
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>گرفتن عکس با دوربین</DialogTitle>
          <DialogDescription>دوربین را روی چهره‌ی فرد بگیرید و دکمه‌ی ثبت را بزنید.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>خطا</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : (
            <video ref={videoRef} className="w-full rounded-md bg-black aspect-video" muted playsInline />
          )}
        </DialogBody>
        {!error && (
          <DialogFooter>
            <Button type="button" variant="primary" disabled={!ready} onClick={handleCapture}>
              <KeenIcon icon="camera" className="me-1 text-xs" />
              ثبت عکس
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}
