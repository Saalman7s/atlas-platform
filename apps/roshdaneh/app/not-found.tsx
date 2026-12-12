import Link from 'next/link'
import { Button } from '@atlas/ui'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center" dir="rtl">
      <h1 className="text-6xl font-black text-primary">۴۰۴</h1>
      <h2 className="text-xl font-bold">صفحه پیدا نشد</h2>
      <p className="text-sm text-muted-foreground max-w-md">
        صفحه‌ای که به دنبالش هستید وجود ندارد یا منتقل شده است.
      </p>
      <Button asChild>
        <Link href="/dashboard">بازگشت به داشبورد</Link>
      </Button>
    </div>
  )
}
