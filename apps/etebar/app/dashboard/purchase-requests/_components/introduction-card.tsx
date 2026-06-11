'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toJalali } from '@atlas/persian-date'
import { FileText, Printer, Download, QrCode } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import QRCodeLib from 'qrcode'
import Link from 'next/link'

interface IntroductionCardProps {
  introduction: {
    id: string
    introNumber: string
    status: string
    expiryDate: string
    issueDate: string
    monthlyLimit: string
  }
  personnel: {
    firstName: string
    lastName: string
  }
  supplier: {
    name: string
  }
  purchaseRequestId: string
}

export function IntroductionCard({ 
  introduction, 
  personnel, 
  supplier, 
  purchaseRequestId 
}: IntroductionCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('')

  useEffect(() => {
    const generateQR = async () => {
      try {
        const baseUrl = window.location.origin
        const url = `${baseUrl}/dashboard/purchase-requests/${purchaseRequestId}`
        const dataUrl = await QRCodeLib.toDataURL(url, {
          width: 200,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#FFFFFF',
          },
        })
        setQrDataUrl(dataUrl)
      } catch (error) {
        console.error('Error generating QR code:', error)
      }
    }

    generateQR()
  }, [purchaseRequestId])

  const statusVariant = introduction.status === 'ACTIVE' ? 'success' : 'secondary'
  const statusLabel = 
    introduction.status === 'ACTIVE' ? 'فعال' : 
    introduction.status === 'USED' ? 'استفاده شده' : 
    introduction.status === 'EXPIRED' ? 'منقضی شده' : 'لغو شده'

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          معرفی‌نامه صادر شده
        </CardTitle>
        <CardDescription>برای اسکن توسط فروشگاه و چاپ</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* QR Code */}
        {qrDataUrl && (
          <div className="flex flex-col items-center gap-3 p-4 bg-muted/30 rounded-lg">
            <img
              src={qrDataUrl}
              alt="QR Code"
              className="rounded-lg border bg-white"
            />
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <QrCode className="h-3 w-3" />
              <span>فروشگاه با اسکن می‌تواند جزئیات را مشاهده کند</span>
            </div>
          </div>
        )}

        {/* اطلاعات معرفی‌نامه */}
        <div className="space-y-2 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">شماره معرفی‌نامه:</span>
            <Badge variant="outline" className="font-mono">
              {introduction.introNumber}
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">وضعیت:</span>
            <Badge variant={statusVariant}>{statusLabel}</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">پرسنل:</span>
            <span className="font-medium">
              {personnel.firstName} {personnel.lastName}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">فروشگاه:</span>
            <span className="font-medium">{supplier.name}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">اعتبار:</span>
            <Badge variant="success">
              {formatCurrency(Number(introduction.monthlyLimit))}
            </Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">تاریخ صدور:</span>
            <span className="font-medium">
              {toJalali(new Date(introduction.issueDate))}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">تاریخ انقضا:</span>
            <span className="font-medium">
              {toJalali(new Date(introduction.expiryDate))}
            </span>
          </div>
        </div>

        {/* دکمه‌های چاپ */}
        <div className="flex gap-2">
          <Link
            href={`/dashboard/introductions/${introduction.id}/print`}
            className="flex-1"
          >
            <Button variant="primary" className="w-full">
              <Printer className="me-2 h-4 w-4" />
              چاپ
            </Button>
          </Link>
          <Link
            href={`/dashboard/introductions/${introduction.id}/print`}
            className="flex-1"
          >
            <Button variant="outline" className="w-full">
              <Download className="me-2 h-4 w-4" />
              PDF
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
