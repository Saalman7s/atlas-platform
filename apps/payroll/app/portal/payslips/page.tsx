// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-cards/mini-cards/
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keen-icon'
import { toJalali } from '@atlas/persian-date'

interface Payslip {
  id: string
  month: number
  year: number
  filePath: string
  uploadedAt: string
}

const MONTHS = [
  '', 'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

export default function MyPayslipsPage() {
  const [payslips, setPayslips] = useState<Payslip[]>([])
  const [loading, setLoading] = useState(true)
  const [notAuth, setNotAuth] = useState(false)
  const [downloading, setDownloading] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    fetchPayslips()
  }, [])

  async function fetchPayslips() {
    setLoading(true)
    try {
      const res = await fetch('/api/portal/my-payslips')
      
      if (res.status === 401) {
        setNotAuth(true)
        return
      }
      
      const data = await res.json()
      setPayslips(data.data || [])
    } catch (error) {
      console.error('Error fetching payslips:', error)
    } finally {
      setLoading(false)
    }
  }

  async function downloadPayslip(id: string) {
    setDownloading(id)
    try {
      const res = await fetch(`/api/portal/payslip/${id}/download`)
      
      if (!res.ok) {
        alert('خطا در دانلود فیش')
        return
      }
      
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `payslip-${id}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Download error:', error)
      alert('خطا در دانلود فیش')
    } finally {
      setDownloading(null)
    }
  }

  if (notAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Card className="max-w-md w-full p-10 text-center">
          <div className="flex items-center justify-center mb-5">
            <div className="flex items-center justify-center size-16 rounded-xl bg-warning/10">
              <KeenIcon icon="shield-cross" className="text-3xl text-warning" />
            </div>
          </div>
          <h3 className="text-lg font-medium mb-2">دسترسی غیرمجاز</h3>
          <p className="text-sm text-muted-foreground mb-5">
            لطفاً ابتدا وارد شوید
          </p>
          <Button 
            variant="primary" 
            className="w-full justify-center"
            onClick={() => router.push('/portal/login')}
          >
            ورود به سیستم
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center size-12 rounded-xl bg-primary">
                <KeenIcon icon="document" className="text-2xl text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-medium text-mono">فیش‌های حقوقی من</h1>
                <p className="text-sm text-muted-foreground">
                  {payslips.length} فیش موجود
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                document.cookie = 'personnel-token=; path=/; max-age=0'
                router.push('/portal/login')
              }}
            >
              <KeenIcon icon="exit-left" />
              خروج
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="animate-spin">
                <KeenIcon icon="loading" className="text-3xl text-primary" />
              </div>
              <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>
            </div>
          </div>
        ) : payslips.length === 0 ? (
          <Card className="p-10 text-center">
            <div className="flex items-center justify-center mb-5">
              <div className="flex items-center justify-center size-16 rounded-xl bg-muted">
                <KeenIcon icon="file-deleted" className="text-3xl text-muted-foreground" />
              </div>
            </div>
            <h3 className="text-lg font-medium mb-2">فیشی یافت نشد</h3>
            <p className="text-sm text-muted-foreground">
              هنوز فیش حقوقی برای شما ثبت نشده است
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-7.5">
            {payslips.map((slip) => (
              <Card key={slip.id} className="flex flex-col items-center p-5 lg:py-10">
                {/* Icon */}
                <div className="mb-3.5">
                  <div className="flex items-center justify-center size-20 rounded-full bg-primary/10 ring-1 ring-primary/20">
                    <KeenIcon icon="document" className="text-4xl text-primary" />
                  </div>
                </div>

                {/* Month/Year */}
                <div className="flex items-center justify-center gap-1.5 mb-2">
                  <h3 className="text-base leading-5 font-medium text-mono">
                    {MONTHS[slip.month]} {slip.year}
                  </h3>
                </div>

                {/* Upload Date */}
                <div className="text-sm text-secondary-foreground mb-4">
                  {toJalali(slip.uploadedAt)}
                </div>

                {/* Download Button */}
                <Button
                  variant="primary"
                  className="w-full justify-center"
                  onClick={() => downloadPayslip(slip.id)}
                  disabled={downloading === slip.id}
                >
                  {downloading === slip.id ? (
                    <>
                      <KeenIcon icon="loading" className="animate-spin" />
                      در حال دانلود...
                    </>
                  ) : (
                    <>
                      <KeenIcon icon="file-down" />
                      دانلود فیش
                    </>
                  )}
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
