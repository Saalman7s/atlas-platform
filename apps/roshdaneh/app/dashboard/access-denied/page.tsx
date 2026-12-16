import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'

export default function AccessDenied() {
  return <main dir="rtl" className="mx-auto max-w-lg px-4 py-16">
    <section className="space-y-4 rounded-2xl border bg-card p-6 text-center">
      <ShieldAlert className="mx-auto size-10 text-primary" aria-hidden />
      <h1 className="text-xl font-bold">شما به این بخش دسترسی ندارید</h1>
      <p className="text-sm leading-7 text-muted-foreground">برای بررسی دسترسی خود با مدیر مجموعه تماس بگیرید.</p>
      <Link href="/dashboard/profile" className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-primary-foreground">بازگشت به پروفایل</Link>
    </section>
  </main>
}
