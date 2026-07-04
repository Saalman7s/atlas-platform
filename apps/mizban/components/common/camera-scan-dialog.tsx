'use client'

import { useEffect, useRef, useState } from 'react'
import type { DecodeHintType } from '@zxing/library'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody } from '@/components/ui/dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

type CameraScanDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  onDetected: (text: string) => void
}

interface DetectedBarcode {
  rawValue: string
}

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>
}

interface BarcodeDetectorConstructorLike {
  new (options?: { formats?: string[] }): BarcodeDetectorLike
  getSupportedFormats?: () => Promise<string[]>
}

const NATIVE_FORMATS = [
  'qr_code',
  'code_128',
  'code_39',
  'ean_13',
  'ean_8',
  'itf',
  'codabar',
  'pdf417',
  'data_matrix',
  'aztec',
]

export function CameraScanDialog({ open, onOpenChange, title, onDetected }: CameraScanDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<{ stop: () => void } | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const intervalRef = useRef<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let cancelled = false

    function cleanup() {
      if (intervalRef.current !== null) {
        window.clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      controlsRef.current?.stop()
      controlsRef.current = null
    }

    async function startNative(): Promise<boolean> {
      const BarcodeDetectorCtor = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructorLike })
        .BarcodeDetector
      if (!BarcodeDetectorCtor) return false

      const supported = (await BarcodeDetectorCtor.getSupportedFormats?.()) ?? NATIVE_FORMATS
      const formats = NATIVE_FORMATS.filter((f) => supported.includes(f))
      const detector = new BarcodeDetectorCtor({ formats: formats.length ? formats : undefined })

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
      })
      if (cancelled || !videoRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return true
      }
      streamRef.current = stream
      videoRef.current.srcObject = stream
      await videoRef.current.play()

      intervalRef.current = window.setInterval(async () => {
        if (cancelled || !videoRef.current) return
        try {
          const barcodes = await detector.detect(videoRef.current)
          if (barcodes.length > 0 && !cancelled) {
            onDetected(barcodes[0].rawValue)
            onOpenChange(false)
          }
        } catch {
          // transient decode error on a single frame, keep scanning
        }
      }, 250)

      return true
    }

    async function startZxing() {
      const { BrowserMultiFormatReader, HTMLCanvasElementLuminanceSource } = await import('@zxing/browser')
      const { DecodeHintType } = await import('@zxing/library')
      // Upstream bug: getTempCanvasElement() checks `null === this.tempCanvasElement`, but the
      // field is never initialized and starts as `undefined`, so the lazy-init branch never runs
      // and rotate() always throws "Could not create a Canvas element." This only surfaces when
      // TRY_HARDER triggers OneDReader's rotation fallback for 1D barcodes (QR never hits this path).
      const proto = HTMLCanvasElementLuminanceSource.prototype as unknown as {
        tempCanvasElement?: HTMLCanvasElement
        canvas: HTMLCanvasElement
        getTempCanvasElement?: () => HTMLCanvasElement
      }
      proto.getTempCanvasElement = function (this: typeof proto) {
        if (!this.tempCanvasElement) {
          const tempCanvasElement = this.canvas.ownerDocument.createElement('canvas')
          tempCanvasElement.width = this.canvas.width
          tempCanvasElement.height = this.canvas.height
          this.tempCanvasElement = tempCanvasElement
        }
        return this.tempCanvasElement
      }
      // No POSSIBLE_FORMATS restriction: the national ID card's barcode symbology is unknown
      // (could be a 2D format like PDF417/DataMatrix, not just 1D/QR), so let the reader try everything.
      const hints = new Map<DecodeHintType, unknown>([[DecodeHintType.TRY_HARDER, true]])
      const reader = new BrowserMultiFormatReader(hints)
      const constraints: MediaStreamConstraints = {
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
      }
      const controls = await reader.decodeFromConstraints(constraints, videoRef.current ?? undefined, (result) => {
        if (result && !cancelled) {
          onDetected(result.getText())
          onOpenChange(false)
        }
      })
      if (cancelled) {
        controls.stop()
        return
      }
      controlsRef.current = controls
    }

    async function start() {
      try {
        // Prefer the browser's native Shape Detection API: hardware/OS-accelerated and far more
        // reliable for 1D barcodes than the zxing-js fallback. Only Chromium browsers support it.
        const usedNative = await startNative()
        if (!usedNative) await startZxing()
      } catch {
        if (!cancelled) setError('دسترسی به دوربین ممکن نشد. اجازه‌ی دسترسی را بررسی کنید.')
      }
    }

    setError(null)
    start()

    return () => {
      cancelled = true
      cleanup()
    }
  }, [open, onDetected, onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>دوربین را روی بارکد یا QR بگیرید تا به‌صورت خودکار خوانده شود.</DialogDescription>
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
      </DialogContent>
    </Dialog>
  )
}
