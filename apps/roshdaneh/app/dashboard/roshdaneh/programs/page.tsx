import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { ArrowUpLeft, CalendarDays, MapPin, MessageCircle, Sparkles } from 'lucide-react'

export default function ProgramsPage() {
  return <main className="mx-auto max-w-3xl space-y-5 p-4 md:p-6" dir="rtl">
    <header className="flex items-center gap-3"><Link href="/dashboard/roshdaneh" aria-label="بازگشت به رشدانه+" className="rounded-full p-2 text-muted-foreground hover:bg-muted"><ArrowUpLeft className="size-5" /></Link><div><h1 className="text-2xl font-black">ثبت‌نام‌ها و اردوها</h1><p className="mt-1 text-sm text-muted-foreground">برنامه‌های تربیتی رشدانه+</p></div></header>
    <Card className="overflow-hidden border-emerald-500/20"><div className="h-2 bg-gradient-to-l from-emerald-500 via-teal-400 to-cyan-500"/><CardContent className="space-y-5 p-5 sm:p-7">
      <div className="flex items-start gap-3"><span className="rounded-xl bg-emerald-500/10 p-3 text-emerald-700"><Sparkles className="size-6" /></span><div><p className="text-sm font-bold text-emerald-700">موسسه تربیتی حرکت · مشهد</p><h2 className="mt-1 text-xl font-black">اعتکاف معنوی «راه رشد»</h2></div></div>
      <p className="leading-8 text-muted-foreground">تا حالا شده دلت بخواهد چند روز از شلوغی‌های همیشگی فاصله بگیری و شروع تازه‌ای برای خودت بسازی؟ اعتکاف معنوی «راه رشد» فرصتی برای مکث، خودشناسی، تقویت رابطه با خدا، ساختن رفاقت‌های ماندگار و برداشتن قدم‌های جدی‌تر در مسیر رشد است؛ سه روز کنار مربی‌ها، برای یادگرفتن، خندیدن و تجربه‌های تازه.</p>
      <div className="grid gap-3 rounded-xl bg-muted/50 p-4 text-sm sm:grid-cols-2"><p className="flex items-center gap-2"><MapPin className="size-4 text-primary" />مسجد امام حسن مجتبی علیه‌السلام، مشهد</p><p className="flex items-center gap-2"><CalendarDays className="size-4 text-primary" />سه روز؛ تاریخ و ظرفیت با انتشار برنامه اعلام می‌شود</p></div>
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-sm leading-7"><strong>ویژهٔ اعضای تأییدشدهٔ این باشگاه‌ها:</strong> مؤسسهٔ تربیتی حرکت، ادبستان جوانه‌ها و بسیج خواهران مسجد امام حسن مجتبی علیه‌السلام. برای ثبت درخواست اعتکاف باید جایگاه و عضویت باشگاهی شما در سامانه تأیید شده باشد.</div>
      <div className="flex flex-wrap gap-2"><Link href="/dashboard/itekaf" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-bold text-primary-foreground"><CalendarDays className="size-4" />برنامه و ثبت‌نام نهایی</Link><Link href="/dashboard/registration?intent=itekaf" className="inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold">پیش‌ثبت‌نام و احراز عضویت</Link><a href="https://web.eitaa.com/#@TheMeysam110" target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border px-4 text-sm font-semibold"><MessageCircle className="size-4" />پرسش از برگزارکننده</a></div>
      <p className="text-xs leading-6 text-muted-foreground">جزئیات زمان‌بندی، ظرفیت و هزینه هنوز از طرف برگزارکننده در سامانه ثبت نشده؛ وقتی برنامه منتشر شود، فرم ثبت‌نام همین‌جا فعال می‌شود. برای اطلاع و پیش‌ثبت‌نام اولیه می‌توانی به برگزارکننده پیام بدهی.</p>
    </CardContent></Card>
  </main>
}
