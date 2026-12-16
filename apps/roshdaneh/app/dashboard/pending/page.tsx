'use client'

import Link from 'next/link'
import { Button } from '@atlas/ui'
import { SectionCard } from '@/components/common/section-card'
import { Clock, CheckCircle2, RefreshCw, Loader2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'

export default function PendingPage() {
  const { data: session } = useSession()
  const userId = session?.user?.id
  const { data: status, isFetching: loading, isError, refetch } = useQuery({
    queryKey: ['registration-level2-status', userId],
    enabled: Boolean(userId),
    async queryFn({ signal }): Promise<string> {
      const response = await fetch('/api/auth/register-level2', { signal })
      if (!response.ok) throw new Error('دریافت وضعیت ثبت‌نام انجام نشد.')
      const data = await response.json() as { approvalStatus?: string }
      return data.approvalStatus ?? 'pending'
    },
  })

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4" dir="rtl">
      <SectionCard className="w-full max-w-md" contentClassName="p-6 text-center space-y-4">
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
              {isError && <p className="text-sm text-destructive">دریافت وضعیت ثبت‌نام انجام نشد.</p>}
              <Button variant="outline" onClick={() => { void refetch() }} disabled={loading || !userId}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><RefreshCw className="h-4 w-4 ml-1" /> بررسی وضعیت</>}
              </Button>
              <Link href="/dashboard"><Button variant="ghost">بازگشت</Button></Link>
            </>
          )}
        </SectionCard>
    </div>
  )
}
