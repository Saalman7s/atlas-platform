'use client'

import { useEffect, useState } from 'react'
import QRCodeLib from 'qrcode'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { toast } from 'sonner'

/** بلوک نمایش لینک عمومی + QR قابل چاپ — برای ثبت‌نام و نظرسنجی (§۴.۳ سند). */
export function QrLinkBlock({ title, url }: { title: string; url: string }) {
  const [qrDataUrl, setQrDataUrl] = useState('')

  useEffect(() => {
    QRCodeLib.toDataURL(url, { width: 240, margin: 2 }).then(setQrDataUrl).catch(() => setQrDataUrl(''))
  }, [url])

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>{title}</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent className="flex flex-col sm:flex-row items-center gap-4">
        {qrDataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qrDataUrl} alt="QR" className="size-40 rounded-md border border-border" />
        )}
        <div className="flex-1 w-full space-y-2">
          <Input readOnly dir="ltr" value={url} onClick={(e) => e.currentTarget.select()} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(url)
              toast.success('لینک کپی شد')
            }}
          >
            کپی لینک
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
