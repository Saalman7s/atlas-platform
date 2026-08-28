// Source: apps/mizban/components/common/camera-scan-dialog.tsx — کپی + تطبیق برای اسکن بارکد محصول
// (BarcodeDetector بومی با fallback به @zxing/library) + بررسی صریح مبدأ امن (تلهٔ ۳ در docs/bazaar/PLAN.md:
// http://<IP شبکهٔ محلی>:3007 مبدأ امن نیست، دوربین را مرورگر اصلاً در دسترس نمی‌گذارد)
'use client'

import { useEffect, useRef, useState } from 'react'
import type { DecodeHintType } from '@zxing/library'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody } from '@atlas/ui'
import { Alert, AlertDescription, AlertTitle } from '@atlas/ui'
import { normalizeBarcode } from '@atlas/persian-text'

type BarcodeScanDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title?: string
  onDetected: (barcode: string) => void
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

// فقط فرمت‌های بارکد کالا — بدون qr_code/pdf417/data_matrix/aztec که برای بارکد محصول کاربرد ندارند
const BARCODE_FORMATS = ['ean_13', 'ean_8', 'code_128', 'code_39', 'itf', 'codabar', 'upc_a', 'upc_e']

const INSECURE_ORIGIN_MESSAGE =
  'اسکن با دوربین نیاز به HTTPS دارد؛ از بارکدخوان یا ورود دستی استفاده کنید.'

/** مرورگرها دوربین را فقط روی مبدأ امن (HTTPS یا localhost) می‌دهند — تلهٔ ۳ در docs/bazaar/PLAN.md */
function isSecureOriginForCamera(): boolean {
  if (typeof window === 'undefined') return false
  return window.isSecureContext && typeof navigator.mediaDevices?.getUserMedia === 'function'
}

export function BarcodeScanDialog({
  open,
  onOpenChange,
  title = 'اسکن بارکد با دوربین',
  onDetected,
}: BarcodeScanDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<{ stop: () => void } | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const intervalRef = useRef<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return

    // بررسی مبدأ امن قبل از هر تلاشی برای دسترسی به دوربین — این وضعیت در محیط تعاونی واقعاً
    // رخ می‌دهد (IP شبکهٔ محلی روی HTTP)، پس نباید کرش کند یا خطای مبهم مرورگر نشان دهد.
    if (!isSecureOriginForCamera()) {
      setError(INSECURE_ORIGIN_MESSAGE)
      return
    }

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

    function detect(raw: string) {
      onDetected(normalizeBarcode(raw))
      onOpenChange(false)
    }

    async function startNative(): Promise<boolean> {
      const BarcodeDetectorCtor = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructorLike })
        .BarcodeDetector
      if (!BarcodeDetectorCtor) return false

      const supported = (await BarcodeDetectorCtor.getSupportedFormats?.()) ?? BARCODE_FORMATS
      const formats = BARCODE_FORMATS.filter((f) => supported.includes(f))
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
            detect(barcodes[0].rawValue)
          }
        } catch {
          // خطای گذرای رمزگشایی روی یک فریم، اسکن ادامه می‌یابد
        }
      }, 250)

      return true
    }

    async function startZxing() {
      const { BrowserMultiFormatReader, HTMLCanvasElementLuminanceSource } = await import('@zxing/browser')
      const { DecodeHintType, BarcodeFormat } = await import('@zxing/library')
      // باگ بالادستی: getTempCanvasElement() چک می‌کند `null === this.tempCanvasElement`، ولی فیلد
      // هرگز مقداردهی اولیه نمی‌شود و از `undefined` شروع می‌کند، پس شاخهٔ lazy-init هرگز اجرا
      // نمی‌شود و rotate() همیشه پرتاب می‌کند "Could not create a Canvas element." این فقط زمانی
      // بروز می‌کند که TRY_HARDER مسیر چرخش OneDReader را برای بارکدهای 1D فعال کند.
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
      const formatMap: Record<string, unknown> = {
        ean_13: BarcodeFormat.EAN_13,
        ean_8: BarcodeFormat.EAN_8,
        code_128: BarcodeFormat.CODE_128,
        code_39: BarcodeFormat.CODE_39,
        itf: BarcodeFormat.ITF,
        codabar: BarcodeFormat.CODABAR,
        upc_a: BarcodeFormat.UPC_A,
        upc_e: BarcodeFormat.UPC_E,
      }
      const hints = new Map<DecodeHintType, unknown>([
        [DecodeHintType.TRY_HARDER, true],
        [DecodeHintType.POSSIBLE_FORMATS, Object.values(formatMap)],
      ])
      const reader = new BrowserMultiFormatReader(hints)
      const constraints: MediaStreamConstraints = {
        video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
      }
      const controls = await reader.decodeFromConstraints(constraints, videoRef.current ?? undefined, (result) => {
        if (result && !cancelled) {
          detect(result.getText())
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
        // ابتدا Shape Detection API بومی مرورگر (شتاب‌دهی سخت‌افزار/سیستم‌عامل، برای بارکدهای 1D
        // بسیار قابل‌اعتمادتر از zxing-js است). فقط مرورگرهای Chromium پشتیبانی می‌کنند.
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
          <DialogDescription>دوربین را روی بارکد بگیرید تا به‌صورت خودکار خوانده شود.</DialogDescription>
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
