'use client'

import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { Clock, CheckCircle2, RefreshCw, Loader2 } from 'lucide-react'
import { useState, useEffect } from 'react'

export default function PendingPage() {
  const [status, setStatus] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const check = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/auth/register-level2')
      const d = await res.json()
      setStatus(d.approvalStatus ?? 'pending')
    } catch {}
    finally { setLoading(false) }
  }

  useEffect(() => { check() }, [])

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4" dir="rtl">
      <Card className="w-full max-w-md">
        <CardContent className="p-6 text-center space-y-4">
          {status === 'approved' ? (
            <>
              <CheckCircle2 className="h-16 w-16 text-emerald-500 mx-auto" />
              <h2 className="text-xl font-black">تأیید شد!</h2>
              <p className="text-sm text-muted-foreground">حساب شما تأیید شد. اکنون می‌توانید از امکانات استفاده کنید.</p>
              <Link href="/dashboard"><Button>ورود به داشبورد</Button></Link>
            </>
          ) : (
            <>
              <Clock className="h-16 w-16 text-amber-500 mx-auto animate-pulse" />
              <h2 className="text-xl font-black">در انتظار تأیید</h2>
              <p className="text-sm text-muted-foreground">
                درخواست ثبت‌نام سطح ۲ شما ارسال شده و در حال بررسی توسط مدیر است.
                پس از تأیید، از طریق ایتا یا پیامک به شما اطلاع داده می‌شود.
              </p>
              <Button variant="outline" onClick={check} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><RefreshCw className="h-4 w-4 ml-1" /> بررسی وضعیت</>}
              </Button>
              <Link href="/dashboard"><Button variant="ghost">بازگشت</Button></Link>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}